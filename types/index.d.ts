export type Mood = 'idle' | 'thinking' | 'working' | 'worried' | 'dance' | 'sleep'
export type Buddy = { mood: Mood; move: string; isOut: boolean }

declare module 'claude-code' {
  interface PluginState {
    'peach-buddy': { buddy: Shaped<Buddy> }
  }
}
