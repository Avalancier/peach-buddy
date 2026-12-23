# Peach buddy

A little peach pixel-art buddy that roams over your Claude Code chat and reacts to what Claude is doing:

- walks and jumps around the chat area, standing on lines of text and hopping off any it covers
- shows thinking dots while Claude reads your message, and hurries about while Claude runs tools
- shakes and sweats when a command fails
- does a random dance when Claude finishes a reply
- falls asleep after 90 seconds of quiet

Drag it to pick it up and drop it somewhere else. Click it to pet it. Type `/buddy` to hide it or call it back.

It roams in the Code tab of the Claude desktop app. The terminal shows a small text face beside the prompt instead.

## Install

At the prompt of a terminal session:

```
/plugin install peach-buddy --marketplace Avalancier/peach-buddy
```

From a shell:

```
claude plugin install peach-buddy --marketplace Avalancier/peach-buddy
```

Answer `y` to add the marketplace, then pick a scope.

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Avalancier/peach-buddy`, then Add plugin.

## License

MIT
