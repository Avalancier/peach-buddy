# Peach buddy

A tiny peach pixel-art buddy that lives in a panel beside your Claude Code chat and reacts to what Claude is doing:

- bobs with thinking dots while Claude reads your message
- hops and waves while Claude runs tools
- shakes and sweats when a command fails
- does a random dance (bounce, spin, sway, squish or jump) when Claude finishes a reply
- falls asleep after 90 seconds of quiet

Press **Pet** for hearts or **Dance** for a move. Type `/buddy` to bring the panel back if you close it. The animation is smooth vector pixel art in the Claude desktop app; the terminal shows a small text face instead.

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
