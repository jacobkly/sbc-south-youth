/**
 * What the church believes, from its own statement (`beliefsUrl`), said in
 * our own words. Never add a belief the church's page doesn't have.
 *
 * TODO(leadership): the pastors approve this wording.
 */
export type Belief = { title: string; body: string[]; verses: string };

export const beliefs = {
  lede: "We believe what our whole church believes. Here it is in plain words, with where to find it in the Bible.",

  list: [
    {
      title: "The Bible",
      body: [
        "The Bible, Old and New Testament, is God’s message to us. It’s never wrong, and it has the final say on what we believe and how we live. We don’t need anything added to it.",
      ],
      verses: "2 Timothy 3:15–17, 1 Thessalonians 2:13, 2 Peter 1:21",
    },
    {
      title: "One God",
      body: [
        "There is only one true God. He has always existed, nobody made him, and he made heaven and earth.",
        "He is one God in three persons: the Father, the Son, and the Holy Spirit. That’s what the word Trinity means.",
      ],
      verses: "Deuteronomy 6:4, Isaiah 43:10, Genesis 1:1, Matthew 28:19, Luke 3:22",
    },
    {
      title: "Jesus",
      body: [
        "Jesus is the Son of God, and he is God, with no beginning and no end. He was born of a virgin, never sinned, and did miracles.",
        "He died on the cross in our place, rose from the dead in his body, and went up to heaven.",
      ],
      verses: "Matthew 1:23, Hebrews 7:26, Acts 10:38, 2 Corinthians 5:21, 1 Corinthians 15:4, Acts 1:9–11",
    },
    {
      title: "Why we need him",
      body: [
        "God made people in his image, male and female, good and without sin. But people chose to disobey him. That sin cost us the nature God gave us. It brought death to our bodies, and spiritual death, which means being separated from God.",
      ],
      verses: "Genesis 1:27, Genesis 2:17, Genesis 3:6, Romans 5:12–19",
    },
    {
      title: "Being saved",
      body: [
        "Being saved means God frees us from sin and spiritual death. Forgiveness is his free gift to everyone who believes and accepts it, and Jesus is the only way.",
        "We’re saved by turning away from our sins and putting our faith in Jesus. From that moment we have the hope of eternal life. The Holy Spirit tells us inside that God has accepted us, and it shows outside in a holy life.",
      ],
      verses: "Acts 4:12, John 3:3, Titus 3:5–7, Romans 8:16, Ephesians 4:24",
    },
    {
      title: "Water baptism",
      body: [
        "The Bible commands it. Everyone who turns from sin and calls Jesus their Savior and Lord should be baptized, all the way under the water. It shows everyone that our old life of sin is dead and we’ve been raised to a new life in him.",
      ],
      verses: "Romans 6:4, 1 Peter 3:21",
    },
    {
      title: "Communion",
      body: [
        "Jesus told the church to do this. The bread and the fruit of the vine are symbols of his body and his blood. We take them to remember how he suffered and died. They remind us that we’ve been brought back to God and share in eternal life in Jesus.",
      ],
      verses: "1 Corinthians 11:24–26, John 6:53–54",
    },
    {
      title: "Baptism in the Holy Spirit",
      body: [
        "This is an important step in a believer’s life. It takes us deeper in prayer, opens the way to spiritual gifts, and gives us power to tell people about Jesus.",
        "When believers are baptized in the Holy Spirit, they speak in other tongues, as the Spirit gives them the words.",
      ],
      verses: "Acts 1:8, Acts 2:4, 1 Corinthians 12",
    },
    {
      title: "Living holy",
      body: [
        "Being made holy means being set apart from evil and given to God. It happens when we turn to Jesus and trust in his death and resurrection. God is holy, so he calls us to live holy too.",
      ],
      verses: "1 Peter 1:14–16",
    },
    {
      title: "The church",
      body: [
        "The church is everyone who believes that only Jesus saves, whatever their age, race, gender, or denomination. It’s his body, God lives in it by his Spirit, and the names of all true believers are written in heaven.",
        "Every believer belongs to that church, and should be part of a local church and a home church too. Together we take the good news to the world, worship God as one, and help each other grow to be like Jesus.",
      ],
      verses: "Ephesians 1:22–23, Ephesians 2:22, Ephesians 4:11–16, Hebrews 12:23, 1 Corinthians 12:13, Acts 1:8, Matthew 28:19–20, Mark 16:15–16",
    },
    {
      title: "Serving",
      body: [
        "When God calls us, we serve. We bring him glory, share the gospel with the world, build up other believers, and meet people’s needs with love and mercy.",
      ],
      verses: "Galatians 2:10, Galatians 6:10, James 1:27",
    },
    {
      title: "Healing",
      body: [
        "God heals. Healing is part of the gospel. Jesus paid for it on the cross, and it’s for every believer.",
      ],
      verses: "Isaiah 53:4–5, Matthew 8:16–17, James 5:14–16",
    },
    {
      title: "Jesus is coming back",
      body: [
        "Believers who have died will be raised, and those still alive will be taken up with them to be with the Lord. That’s the rapture, and it’s our hope.",
        "Then Jesus will return with his people, where everyone can see him, and reign on earth for a thousand years. He’ll bring salvation to the nation of Israel and peace to the earth.",
      ],
      verses: "1 Thessalonians 4:13–17, 1 Corinthians 15:51–52, Matthew 24:27–30, Revelation 1:7, Revelation 19:11–14, Revelation 20:1–6, Ezekiel 37:21–22, Zephaniah 3:19–20, Romans 11:26–27",
    },
    {
      title: "The final judgment",
      body: [
        "Those who died without accepting Jesus will be raised and judged for what they did. Anyone whose name isn’t in the book of life will be punished forever in the lake of fire, along with the devil and his angels, the beast, and the false prophet. The Bible calls it the second death.",
      ],
      verses: "Matthew 25:46, Revelation 20:11–15, Revelation 21:8",
    },
    {
      title: "A new heaven and a new earth",
      body: [
        "God has promised a new heaven and a new earth, and we’re waiting for them. Everything there will be right and good.",
      ],
      verses: "2 Peter 3:13, Revelation 21–22",
    },
    {
      title: "Every human life",
      body: [
        "God made every person in his image, so every human life is sacred, from conception to natural death. That includes babies still in the womb or born early, the elderly, people with disabilities, and anyone at any other stage. God calls us to value and protect them all.",
      ],
      // The church's page says Psalm 138, the number in Russian Bibles.
      verses: "Psalm 139:13–16, Jeremiah 1:4–5",
    },
  ] satisfies Belief[],

  credit: "This all comes from Seattle Bethany Church’s own statement. We only put it in our own words.",
};
