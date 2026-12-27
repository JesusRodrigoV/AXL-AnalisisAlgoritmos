# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

General computer science students learning algorithms and data structures. Used independently for self-study or as a companion tool in algorithm analysis courses. The primary usage situation is a student exploring, visualizing, and understanding algorithm behavior through interactive interfaces.

## Product Purpose

An all-in-one interactive platform for visualizing and learning algorithms. It makes abstract algorithmic concepts tangible through graph editors, step-by-step visualizations, and interactive controls. Success means a student can load the app, pick any algorithm in the curriculum, and build intuition about how it works without external tooling.

## Positioning

Combines graph editing, multiple algorithm visualizations (shortest paths, spanning trees, sorting, assignment, transportation), and math transforms (Laplace, fuzzy logic) in a single cohesive platform — unlike niche tools that cover one algorithm or one category.

## Operating Context

- Student opens the app in a browser (desktop or mobile)
- Navigates from the home page to a specific algorithm module
- Interacts with visual editors (graph canvas), input forms (matrices, parameters), and control panels (step-by-step execution, playback)
- Some modules (Fuzzy, Laplace) bridge to an external MATLAB backend via a local server
- Dark mode toggled globally; persists across modules

## Capabilities and Constraints

- **Graph Editor (Konva canvas):** create, connect, delete, import/export graph structures
- **Algorithm modules:** Johnson, Dijkstra, Kruskal, Assignment (Hungarian), Northwest Corner, Sorting algorithms, Binary Trees
- **External modules:** Fuzzy Logic and Laplace Transform connect to a MATLAB backend (`localhost:3000`)
- **Math rendering:** KaTeX for mathematical notation
- **Charts:** ECharts for data visualization
- **Theme:** Angular Material with light/dark mode via CSS custom properties (`--axl-*` tokens)
- **SSR:** Angular SSR with Firebase hosting
- **Language:** Spanish UI throughout
- **Angular 22** with standalone components, OnPush change detection
- No brand or identity constraints beyond the existing codebase

## Evidence on Hand

- Full runnable Angular app deployed to Firebase Hosting
- Source at `src/app/pages/` with 10+ algorithm modules
- Global design tokens in `src/styles.scss` (CSS custom properties)
- Existing component library in `src/app/shared/components/`

## Product Principles

1. **Visual clarity over decoration** — every interface element exists to make an algorithm's behavior legible, not to fill space
2. **Interactive by default** — students learn by doing; static displays are failures
3. **One platform, many algorithms** — consistency across modules reduces cognitive overhead when switching between topics
4. **Progressive complexity** — start simple (input a graph), reveal detail on demand (step-by-step, matrix views)
5. **Zero setup** — works in a browser with no installation; MATLAB modules are the only external dependency
