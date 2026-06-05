const game = QuestFrame.createStory({
  startScene: "dorm",

  state: {
    time: 45,
    energy: 60,
    confidence: 20,
    inventory: []
  },

  stats: [
    { label: "Minutes left", key: "time" },
    { label: "Energy", key: "energy" },
    { label: "Confidence", key: "confidence" }
  ],

  plugins: [QuestFrame.plugins.achievements],

  scenes: {
    dorm: {
      kicker: "Chapter 1",
      title: "Escape the University",
      text: [
        "Your final exam starts in {{time}} minutes, but your notes are missing and the campus gates are closing.",
        "You wake up in your dorm room with low energy, a suspiciously loud alarm, and one goal: survive the morning."
      ],
      choices: [
        {
          text: "Grab your laptop",
          condition: state => !state.inventory.includes("Laptop"),
          effect: state => state.inventory.push("Laptop"),
          goTo: "dorm",
          
        },
        {
          text: "Drink the emergency coffee",
          condition: state => !state.inventory.includes("Coffee boost"),
          effect: (state, app) => {
            state.energy += 25;
            state.inventory.push("Coffee boost");
            app.unlock("Coffee Drinker");
          },
          goTo: "dorm"
        },
        {
          text: "Leave for the hallway",
          effect: state => { state.time -= 5;  },
          goTo: "hallway"
        }
      ]
    },

    hallway: {
      kicker: "Decision point",
      title: "The Hallway Split",
      text: [
        "The hallway is full of students running in every direction.",
        "A classmate says the professor left a clue in the library. Another student says the cafeteria has free brain-food muffins."
      ],
      choices: [
        {
          text: "Go to the library",
          effect: state => { state.time -= 8; },
          goTo: "library"
        },
        {
          text: "Go to the cafeteria",
          effect: state => { state.time -= 6; },
          goTo: "cafeteria"
        },
        {
          text: "Search the notice board",
          condition: state => !state.inventory.includes("Exam room number"),
          effect: state => {
            state.inventory.push("Exam room number");
            state.confidence += 10;
            state.time -= 4;
          },
          goTo: "hallway"
        },
        {
          text: "Run directly to the exam room",
          condition: state => state.inventory.includes("Exam room number"),
          effect: state => { state.time -= 10; },
          goTo: "exam"
        }
      ]
    },

    library: {
      kicker: "Puzzle room",
      title: "Silent Library, Loud Panic",
      text: [
        "The library is quiet except for the sound of your panic.",
        "A locked study room contains your notes. The keypad asks: Which concept makes UI update when data changes?"
      ],
      choices: [
        {
          text: "Answer: reactive state",
          effect: (state, app) => {
            state.confidence += 35;
            state.inventory.push("Course notes");
            app.unlock("Framework Thinker");
          },
          goTo: "hallway"
        },
        {
          text: "Answer: aggressive clicking",
          effect: state => {
            state.energy -= 10;
            state.confidence -= 5;
          },
          goTo: "library"
        },
        {
          text: "Leave the library",
          goTo: "hallway"
        }
      ]
    },

    cafeteria: {
      kicker: "Side quest",
      title: "The Cafeteria Bargain",
      text: [
        "The cafeteria chef offers you a muffin, but only if you explain what a framework does.",
        "This is somehow normal at your university."
      ],
      choices: [
        {
          text: "Say: it provides structure and reusable tools",
          condition: state => !state.inventory.includes("Muffin"),
          effect: state => {
            state.energy += 20;
            state.confidence += 15;
            state.inventory.push("Muffin");
          },
          goTo: "cafeteria"
        },
        {
          text: "Ask for directions",
          condition: state => !state.inventory.includes("Exam room number"),
          effect: state => {
            state.inventory.push("Exam room number");
            state.time -= 2;
          },
          goTo: "cafeteria"
        },
        {
          text: "Return to the hallway",
          goTo: "hallway"
        }
      ]
    },

    exam: {
      kicker: "Final scene",
      title: "The Exam Room",
      text: [
        "You reach the room with {{time}} minutes left.",
        "You check your bag and prepare for the final decision."
      ],
      choices: [
        {
          text: "Enter confidently with your notes",
          condition: state => state.inventory.includes("Course notes") && state.confidence >= 50,
          goTo: "goodEnding"
        },
        {
          text: "Enter anyway",
          goTo: "mixedEnding"
        },
        {
          text: "Run away dramatically",
          goTo: "chaosEnding"
        }
      ]
    },

    goodEnding: {
      kicker: "Ending A",
      title: "Academic Victory",
      text: [
        "You sit down prepared, energized, and slightly over-caffeinated.",
        "The first question asks you to design a JavaScript framework. Perfect."
      ],
      choices: [
        { text: "Play again", action: (state, app) => app.restart() }
      ]
    },

    mixedEnding: {
      kicker: "Ending B",
      title: "Survival Mode",
      text: [
        "You enter the exam room without everything you wanted.",
        "It is not perfect, but you know enough about QuestFrame.js to improvise."
      ],
      choices: [
        { text: "Try again", action: (state, app) => app.restart() }
      ]
    },

    chaosEnding: {
      kicker: "Ending C",
      title: "The Legendary Escape",
      text: [
        "You run away so dramatically that people assume it is performance art.",
        "Somehow, you get extra credit in the theater department."
      ],
      choices: [
        { text: "Restart", action: (state, app) => app.restart() }
      ]
    }
  }
});

game.mount("#app");
