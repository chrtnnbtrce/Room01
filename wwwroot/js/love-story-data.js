// Scrapbook photographs are optional, relative to wwwroot/images/love-story/.
// Timeline memories use built-in line icons; no photographs are needed for the game.
// Events MUST be listed in their correct chronological order.
window.Room01LoveData = {
    events: [
        { id: "message", title: "An Unexpected Message", clue: "It all started on Threads, with a message I wasn't expecting.", icon: "message" },
        { id: "talking", title: "Getting to Know Each Other", clue: "That first message turned into conversations and a chance to know each other.", icon: "conversation" },
        { id: "courtship", title: "A Question Through a Song", clue: "During the first week of November, he sang to me and asked if he had a chance to court me.", icon: "music" },
        { id: "ongoing", title: "A Story Still Unfolding", clue: "His ongoing courtship, morning wake-up calls, reassurance, and everyday efforts.", icon: "heart" }
    ],
    scrapbook: [
        { type: "photo", photo: "together.jpg", caption: "An unexpected connection.", fallback: "Our photograph together" },
        { title: "Meet My Suitor — Dyjay", text: "Dyjay is a very loving man who always finds a way to make me smile and laugh. He understands me even on my hardest days, and I appreciate how he makes me feel cared for, even when things become difficult." },
        { title: "How Our Story Began", text: "Our story began on Threads. He randomly sent me a message, and from that unexpected interaction, we started talking and getting to know each other." },
        { title: "Beyond My First Impression", text: "At first, I thought he was unapproachable because of his serious, somewhat intimidating facial expression. But as I got to know him, I discovered a loving and understanding person who was completely different from my initial impression." },
        { title: "The Beginning of His Courtship", text: "During the first week of November, he sang something to me and asked if he had a chance to court me. That moment became the beginning of another chapter in our story." },
        { title: "What Makes Him Special", text: "What makes him special to me is how he remembers even the smallest details about me. Whenever life becomes overwhelming, he reminds me that everything I am going through will eventually be worth it. His words and presence mean so much to me." },
        { title: "My Favorite Little Things", text: "He has become my personal alarm clock, always waking me up in the morning. He also reminds me about the things I need to accomplish for my academics. These simple gestures make me happy because they show how much he cares about my everyday life." },
        { type: "photo", photo: "first-meeting.jpg", caption: "The day we finally met.", fallback: "A memory from our first meeting" },
        { label: "MY FAVORITE MEMORY", title: "The First Time We Met", text: "One of my favorite memories is the first time we met in person. I remember how happy I felt that day. There wasn't any awkwardness between us, and somehow, it felt as though I had already seen him many times before. Being with him felt unexpectedly comfortable and natural." },
        { title: "What His Courtship Means to Me", text: "His courtship makes me feel happy, loved, and appreciated. What I value most is how he gives me reassurance even when I don't ask for it. His actions remind me that care can be expressed through consistency, understanding, and the little things someone chooses to do every day." },
        { type: "letter", title: "A Little Letter to You", text: "Dear Dyjay,\n\nI hope that all your wishes and dreams in life come true. I hope you achieve the success you've been working toward and become the person you aspire to be. Whatever life brings your way, I want you to know that I will always have your back, just as you have been there for me through every situation.\n\nThank you for understanding me, remembering the little things about me, and making me feel loved and appreciated. I will always be rooting for you.", signature: "— Chretienne" }
    ]
};
