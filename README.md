# QuestFrame.js

QuestFrame.js is a lightweight JavaScript framework for branching interactive web experiences.

It can be used to build:

- choose-your-own-adventure games
- decision-based learning simulations
- interactive training apps
- onboarding flows
- visual novel style web apps

## Running the demo

Open `index.html` in a browser.

No build step, no npm install, and no external dependencies are required.

## Basic usage

```html
<div id="app"></div>

<script src="questframe.js"></script>
<script>
const story = QuestFrame.createStory({
  state: {
    courage: 0,
    inventory: []
  },

  stats: [
    { label: "Courage", key: "courage" }
  ],

  scenes: {
    start: {
      title: "The Locked Gate",
      text: "A guard blocks your path.",
      choices: [
        {
          text: "Talk to the guard",
          effect: state => { state.courage += 1; },
          goTo: "guard"
        }
      ]
    },

    guard: {
      title: "The Guard",
      text: "The guard lets you pass.",
      choices: [
        { text: "Continue", goTo: "city" }
      ]
    },

    city: {
      title: "The City",
      text: "You made it."
    }
  }
});

story.mount("#app");
</script>
```

## Main API

### `QuestFrame.createStory(config)`

Creates a new story application.

Important config fields:

- `startScene`: first scene id
- `state`: initial app state
- `stats`: values shown in the side panel
- `scenes`: all story scenes
- `plugins`: optional framework plugins
- `theme`: optional class-name customization

### Scene object

```js
{
  kicker: "Chapter 1",
  title: "Scene title",
  text: [
    "First paragraph",
    "Second paragraph"
  ],
  choices: []
}
```

### Choice object

```js
{
  text: "Choice label",
  condition: state => state.energy > 10,
  effect: state => { state.energy -= 10; },
  goTo: "nextScene"
}
```

Choice fields:

- `text`: text shown on the button
- `condition`: optional function that decides whether the choice is visible
- `effect`: optional function that modifies state
- `goTo`: optional next scene id
- `action`: optional custom function

## Built-in features

- scene rendering
- choice engine
- reactive state
- conditional choices
- choice effects
- history and Back button
- Save/Load using localStorage
- Restart
- inventory panel
- stats panel
- plugin support
- achievement plugin example
- HTML escaping for safer templates

