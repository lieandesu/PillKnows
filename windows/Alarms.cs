using System.Text.Json;
using System.Text.Json.Serialization;

// Only timing information crosses the browser boundary. Days follow JS Sunday = 0.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
record Alarm(DateOnly Start, DateOnly? End, int[] Days, TimeOnly[] Times)
{
    public bool Valid() => End is null || End >= Start;
    public bool Due(DateTime now)
    {
        var date = DateOnly.FromDateTime(now);
        return date >= Start && (End is null || date <= End)
            && Days.Contains((int)now.DayOfWeek) && Times.Contains(new TimeOnly(now.Hour, now.Minute));
    }
}

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
record Schedule(Guid Owner, long Revision, Alarm[] Alarms)
{
    public bool Valid() => Owner != Guid.Empty && Revision >= 0 && Alarms is { Length: <= 1000 }
        && Alarms.All(a => a is not null && a.Valid() && a.Days is { Length: > 0 and <= 7 }
            && a.Days.All(d => d >= 0 && d <= 6) && a.Times is { Length: > 0 and <= 1440 }
            && a.Times.All(t => t.Ticks % TimeSpan.TicksPerMinute == 0));
}

class AlarmStore(string directory)
{
    readonly string path = Path.Combine(directory, "alarms.json");
    readonly object gate = new();
    Schedule? current;
    DateTime? last;

    public void Load()
    {
        if (!File.Exists(path)) return;
        var saved = JsonSerializer.Deserialize<Schedule>(File.ReadAllText(path));
        if (saved?.Valid() != true) throw new InvalidDataException();
        current = saved;
    }

    public int Replace(Schedule next)
    {
        if (!next.Valid()) return 400;
        lock (gate)
        {
            if (current != null && current.Owner != next.Owner) return 409;
            if (current != null && next.Revision < current.Revision) return 412;
            if (current != null && next.Revision == current.Revision) return 204;
            if (current == null && next.Alarms.Length == 0) return 204;
            Directory.CreateDirectory(directory);
            File.WriteAllText(path + ".tmp", JsonSerializer.Serialize(next));
            File.Move(path + ".tmp", path, true);
            current = next;
            return 204;
        }
    }

    public void Clear()
    {
        lock (gate)
        {
            File.Delete(path);
            current = null;
        }
    }

    public bool Ring(DateTime now)
    {
        var minute = new DateTime(now.Year, now.Month, now.Day, now.Hour, now.Minute, 0);
        lock (gate)
        {
            if (last == minute || current?.Alarms.Any(a => a.Due(minute)) != true) return false;
            last = minute;
            return true;
        }
    }
}
