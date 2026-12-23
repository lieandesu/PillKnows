static class AlarmChecks
{
    public static int Run()
    {
        var temp = Directory.CreateTempSubdirectory("PillKnows-check-");
        var store = new AlarmStore(temp.FullName);
        var owner = Guid.NewGuid();
        var monday = new DateTime(2026, 12, 21, 8, 0, 10);
        var date = DateOnly.FromDateTime(monday);
        var alarm = new Alarm(date, date.AddDays(2), [1, 3], [new(8, 0), new(12, 0)]);
        var first = new Schedule(owner, 1, [alarm, alarm]);
        static void Check(bool result)
        {
            if (!result) throw new InvalidOperationException("Windows alarm check failed");
        }
        try
        {
            Check(store.Replace(first) == 204);
            Check(!store.Ring(monday.AddDays(-7)) && !store.Ring(monday.AddMinutes(-1)));
            Check(store.Ring(monday) && !store.Ring(monday.AddSeconds(20)));
            Check(store.Ring(monday.AddHours(4)) && !store.Ring(monday.AddDays(1)));
            var restarted = new AlarmStore(temp.FullName);
            restarted.Load();
            Check(restarted.Ring(monday.AddDays(2)) && !restarted.Ring(monday.AddDays(7)));
            Check(restarted.Replace(first with { Owner = Guid.NewGuid() }) == 409);
            Check(restarted.Replace(first with { Alarms = [alarm with { Days = [7] }] }) == 400);
            Check(restarted.Replace(first with { Revision = 2, Alarms = [] }) == 204);
            Check(restarted.Replace(first) == 412 && !restarted.Ring(monday));
            Check((alarm with { End = null }).Due(monday.AddDays(7)));
            Check(!(alarm with { End = date }).Due(monday.AddDays(2)));
            restarted.Clear();
            temp.Delete();
            return 0;
        }
        catch (Exception e)
        {
            File.WriteAllText(Path.Combine(AppContext.BaseDirectory, "test-error.txt"), e.ToString());
            return 1;
        }
    }
}
