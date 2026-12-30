/** The words on Home. Times come from the weekly schedule, and the big event comes from the portal. */
export const home = {
  hero: { title: "See you Friday" },

  friday: {
    title: "Worship, messages about Jesus, then the cafe and hanging out until 9:30 or 10",
    who: "High school and college age, all together.",
  },

  sunday: { who: "The whole church, together." },

  // TODO(leadership): the pastors approve this wording.
  believe: {
    title: "It’s all about Jesus",
    body: "We’re Pentecostal. We believe Jesus saves, heals, and is coming back, and that the Holy Spirit still fills people today, just like in Acts 2.",
  },
} as const;
