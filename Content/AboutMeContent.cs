namespace Room01.Content;

// Shared biography used by Mission 01 and the Personal Archive.
public static class AboutMeContent
{
    public const string FullName = "Chretienne Beatrice A. Neri";
    public const string Age = "20 years old";
    public const string Birthday = "May 2, 2006";
    public const string Introduction = "I am a straightforward person who isn't afraid to speak my mind. I don't let other people's opinions define who I am. Behind my strong personality is someone joyful who always finds a way to keep conversations alive. I often put other people's feelings before my own, but I also know when to distance myself from situations that make me uncomfortable.";
    public const string StrengthTitle = "My Inner Strength";
    public const string StrengthText = "I know how to stand up for myself. I refuse to let anyone belittle me or make me question my worth.";
    public const string GrowthTitle = "Still Growing";
    public const string GrowthText = "Despite my strong personality, I tend to overthink and sometimes allow negative thoughts to get the best of me. These are parts of myself that I am still learning to manage.";
    public const string HappinessTitle = "My Little Happiness";
    public const string HappinessText = "Flowers and spending time with myself bring me genuine happiness. Sometimes, the simplest moments in my own company are all I need.";
    public const string ImpressionsTitle = "Beyond First Impressions";
    public const string ImpressionsText = "People often think I am mean or unapproachable because of how direct I can be. But once you get to know me, you'll discover a different side of me. I appreciate people who take the time to understand my personality rather than judge me based on first impressions.";
    public const string ValuesTitle = "What Matters Most";
    public const string ValuesText = "Above everything else, I value myself. I believe that if I lose who I am, I will eventually lose my spark for everything else. Preserving my identity and inner peace matters deeply to me.";
    public const string FactTitle = "A Random Fact About Me";
    public const string FactText = "I'm allergic to strawberries!";
    public const string NoteTitle = "A little note from me...";
    public const string NoteText = "I may not be everyone's cup of tea, and that's okay. I'd rather be understood for who I truly am than be liked for pretending to be someone else. Thank you for taking the time to discover a little piece of me.";

    public static object Archive => new
    {
        intro = Introduction,
        details = new[]
        {
            new { title = "The Basics", text = $"{FullName}\n{Age} (2026)\n{Birthday}" },
            new { title = StrengthTitle, text = StrengthText },
            new { title = GrowthTitle, text = GrowthText },
            new { title = HappinessTitle, text = HappinessText },
            new { title = ImpressionsTitle, text = ImpressionsText },
            new { title = ValuesTitle, text = ValuesText },
            new { title = FactTitle, text = FactText },
            new { title = NoteTitle, text = NoteText },
        }
    };
}
