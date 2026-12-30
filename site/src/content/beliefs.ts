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
      body: ["The Bible, Old and New Testament, is God’s message to us. We trust it to guide what we believe and how we live."],
      verses: "2 Timothy 3:15–17, 1 Thessalonians 2:13, 2 Peter 1:21",
    },
    {
      title: "One God",
      body: [
        "There is one God. He has always existed, nobody made him, and he made heaven and earth.",
        "He is the Father, the Son, and the Holy Spirit. That’s what people mean by the Trinity.",
      ],
      verses: "Deuteronomy 6:4, Isaiah 43:10, Genesis 1:1, Matthew 28:19, Luke 3:22",
    },
    {
      title: "Jesus",
      body: [
        "Jesus is the Son of God, and he has always been God. He was born of a virgin, never sinned, and did miracles.",
        "He died on the cross in our place, rose from the dead in his body, and went up to heaven.",
      ],
      verses: "Matthew 1:23, Hebrews 7:26, Acts 10:38, 2 Corinthians 5:21, 1 Corinthians 15:4, Acts 1:9–11",
    },
    {
      title: "Why we need him",
      body: [
        "God made people in his image, male and female, good and without sin. People chose to disobey him, and that brought death and separated us from God.",
      ],
      verses: "Genesis 1:27, Genesis 2:17, Genesis 3:6, Romans 5:12–19",
    },
    {
      title: "Being saved",
      body: [
        "God forgives everyone who believes in Jesus. It’s a free gift, and Jesus is the only way to it.",
        "We receive it by turning away from sin and putting our faith in him, and it gives us the hope of eternal life. The Holy Spirit lets us know inside that we’re God’s children, and it shows outside in how we live.",
      ],
      verses: "Acts 4:12, John 3:3, Titus 3:5–7, Romans 8:16, Ephesians 4:24",
    },
    {
      title: "Water baptism",
      body: [
        "Anyone who has turned from sin and calls Jesus their Savior and Lord gets baptized, all the way under the water. It shows that the old life is dead and we’ve been raised to a new one.",
      ],
      verses: "Romans 6:4, 1 Peter 3:21",
    },
    {
      title: "Communion",
      body: [
        "Jesus told us to do this. The bread and the fruit of the vine stand for his body and his blood. We take them to remember how he suffered and died for us, and that we share in his eternal life.",
      ],
      verses: "1 Corinthians 11:24–26, John 6:53–54",
    },
    {
      title: "Baptism in the Holy Spirit",
      body: [
        "The Holy Spirit still fills people today. He takes us deeper in prayer, gives spiritual gifts, and gives us power to tell people about Jesus.",
        "The sign of it is speaking in other tongues, as the Spirit gives the words.",
      ],
      verses: "Acts 1:8, Acts 2:4, 1 Corinthians 12",
    },
    {
      title: "Living holy",
      body: ["God is holy, and he calls us to be holy too. From the day we turn to Jesus, we leave evil behind and give our lives to God."],
      verses: "1 Peter 1:14–16",
    },
    {
      title: "The church",
      body: [
        "The church is everyone who trusts Jesus alone to save them, whatever their age, race, gender, or denomination. It’s his body, and God lives in it by his Spirit.",
        "Every believer should be part of a local church and a home church. Together we worship God, take the good news to the world, and help each other grow to be like Jesus.",
      ],
      verses: "Ephesians 1:22–23, Ephesians 2:22, Ephesians 4:11–16, 1 Corinthians 12:13, Matthew 28:19–20, Mark 16:15–16",
    },
    {
      title: "Serving",
      body: ["When God calls us, we serve. We honor him, share the gospel, build each other up, and meet people’s needs with love and mercy."],
      verses: "Galatians 2:10, Galatians 6:10, James 1:27",
    },
    {
      title: "Healing",
      body: ["God heals. Healing is part of the gospel. Jesus paid for it on the cross, and it’s for every believer."],
      verses: "Isaiah 53:4–5, Matthew 8:16–17, James 5:14–16",
    },
    {
      title: "Jesus is coming back",
      body: [
        "Believers who have died will be raised, and those still alive will be taken up with them to be with the Lord forever.",
        "Then Jesus will return with his people and reign on earth for a thousand years. He’ll bring salvation to the nation of Israel and peace to the whole earth.",
      ],
      verses:
        "1 Thessalonians 4:13–17, 1 Corinthians 15:51–52, Matthew 24:27–30, Revelation 1:7, Revelation 19:11–14, Revelation 20:1–6, Ezekiel 37:21–22, Zephaniah 3:19–20, Romans 11:26–27",
    },
    {
      title: "The final judgment",
      body: [
        "Those who died without accepting Jesus will be raised and judged for what they did. Anyone whose name isn’t in the book of life will be punished forever, along with the devil and his angels. The Bible calls it the second death.",
      ],
      verses: "Matthew 25:46, Revelation 20:11–15, Revelation 21:8",
    },
    {
      title: "A new heaven and a new earth",
      body: ["God will make everything new, and everything there will be right."],
      verses: "2 Peter 3:13, Revelation 21–22",
    },
    {
      title: "Every human life",
      body: [
        "Human life is sacred from conception to natural death. That means every life: unborn and premature babies, people with disabilities, and the elderly. God calls us to value and protect them.",
      ],
      verses: "Psalm 139:13–16, Jeremiah 1:4–5",
    },
  ] satisfies Belief[],

  credit: "This all comes from Seattle Bethany Church’s own statement. We only put it in our own words.",
};
