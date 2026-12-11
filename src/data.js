/* SYNTHETIC DATA. Every person, house, voter ID, part number and list entry here is invented for demonstration.
   It describes no real elector or place and is unsuitable for any official electoral use. */
window.DEMO = {
  // base = entry on the January 2025 roll; draft = entry on the August 2026 draft roll; null = not on that version.
  // Every entry on the draft is also on the final roll in this demo.
  // part and serial = where the entry is printed. Members of one house are deliberately far apart, or in another part.
  // removal = what a later list says about a name that is not on the draft. notice = reason on the notice list.
  people: [
    { id: "p1", house: "D-1", part: 901, epic: "SYN0000101", sex: "M", rel: "son of Hariram Prajapati",
      base: { serial: 12, name: "Ramlal Prajapati", age: 56 }, draft: { serial: 14, name: "Ramlal Prajapati", age: 56 } },
    { id: "p2", house: "D-1", part: 902, epic: "SYN0000102", sex: "F", rel: "wife of Ramlal Prajapati",
      base: { serial: 405, name: "Asha Prajapati", age: 52 }, draft: { serial: 418, name: "Aasha Prajapati", age: 25 } },
    { id: "p3", house: "D-1", part: 901, epic: "SYN0000103", sex: "F", rel: "wife of Hariram Prajapati",
      base: { serial: 187, name: "Shanti Prajapati", age: 81 }, draft: null, removal: { list: "ASDD list", reason: "Dead" } },
    { id: "p4", house: "D-1", part: 901, epic: "SYN0000104", sex: "M", rel: "son of Ramlal Prajapati",
      base: null, draft: { serial: 611, name: "Vikas Prajapati", age: 19 } },

    { id: "p7", house: "D-2", part: 901, epic: "SYN0000203", sex: "M", rel: "son of Karim Sheikh",
      base: { serial: 26, name: "Yusuf Sheikh", age: 66 }, draft: { serial: 29, name: "Yusuf Sheikh", age: 66 } },
    { id: "p5", house: "D-2", part: 901, epic: "SYN0000201", sex: "M", rel: "son of Yusuf Sheikh",
      base: { serial: 27, name: "Imran Sheikh", age: 38 }, draft: { serial: 30, name: "Imran Sheikh", age: 38 } },
    { id: "p6", house: "D-2", part: 902, epic: "SYN0000202", sex: "F", rel: "wife of Imran Sheikh",
      base: { serial: 344, name: "Salma Sheikh", age: 34 }, draft: null, removal: { list: "ASDD list", reason: "Permanently shifted" } },

    { id: "p8", house: "D-3", part: 901, epic: "SYN0000301", sex: "M", rel: "son of Thomas Mathew",
      base: { serial: 41, name: "George Mathew", age: 63 }, draft: { serial: 43, name: "George Mathew", age: 63 } },
    { id: "p9", house: "D-3", part: 901, epic: "SYN0000302", sex: "F", rel: "wife of George Mathew",
      base: { serial: 42, name: "Mary Mathew", age: 59 }, draft: null, removal: { list: "Monthly deletion list, March 2025", reason: "Deleted before SIR" } },
    { id: "p10", house: "D-3", part: 901, epic: "SYN0000303", sex: "M", rel: "son of George Mathew",
      base: { serial: 388, name: "Anil Mathew", age: 29 }, draft: null, removal: { list: "ASDD list", reason: "Absent" } },

    { id: "p11", house: "D-4", part: 902, epic: "SYN0000401", sex: "M", rel: "son of Gurdeep Singh",
      base: { serial: 8, name: "Harjit Singh", age: 47 }, draft: { serial: 9, name: "Harjit Singh", age: 47 }, notice: "Age gap with parent" },
    { id: "p12", house: "D-4", part: 902, epic: "SYN0000402", sex: "F", rel: "wife of Harjit Singh",
      base: { serial: 9, name: "Simran Kaur", age: 44 }, draft: { serial: 10, name: "Simran Kaur", age: 44 } },
    { id: "p13", house: "D-4", part: 901, epic: "SYN0000403", sex: "M", rel: "son of Kartar Singh",
      base: { serial: 530, name: "Gurdeep Singh", age: 74 }, draft: null },

    { id: "p14", house: "D-5", part: 902, epic: "SYN0000501", sex: "F", rel: "wife of Alok Sharma",
      base: { serial: 55, name: "Ritu Sharma", age: 31 }, draft: null, removal: { list: "ASDD list", reason: "Absent" } },
    { id: "p15", house: "D-5", part: 901, epic: "SYN0000599", sex: "F", rel: "wife of Alok Sharma", maybeSameAs: "p14",
      base: null, draft: { serial: 702, name: "Reetu Sharma", age: 32 } },
    { id: "p16", house: "D-5", part: 902, epic: "SYN0000502", sex: "M", rel: "son of Mahesh Sharma",
      base: { serial: 56, name: "Alok Sarma", age: 35 }, draft: { serial: 57, name: "Alok Sharma", age: 35 },
      correction: { list: "Monthly correction list, March 2025", text: "Name: Alok Sarma → Alok Sharma" } }
  ],
  // field visits already saved when the demo opens
  visits: [
    { pid: "p3", by: "Volunteer Meera", at: "12 Sep 2026", answers: { correct: "no", aware: "no", form: "no", testify: "yes" }, remarks: "Met her at home. Alive." },
    { pid: "p10", by: "Volunteer Rohan", at: "10 Sep 2026", answers: { correct: "unable" }, remarks: "House locked." },
    { pid: "p10", by: "Volunteer Meera", at: "14 Sep 2026", answers: { correct: "unable" }, remarks: "Neighbours are not sure whether he still lives here." },
    { pid: "p13", by: "Volunteer Rohan", at: "13 Sep 2026", answers: { correct: "no", aware: "yes", form: "yes", testify: "maybe" }, remarks: "Lives here. No reason found on any list." }
  ],
  follow: { p13: { blo: true, filled: true, submitted: true, ack: false, note: "Form 6 handed in. No receipt yet." } },
  tokens: { p3: { no: 1, done: false } },
  houseNotes: { "D-2": "The family says their daughter Rukhsar, 19, has never been registered. Use “Add a missing voter”." }
};
