# A history of computing

Eight chapters introduce Epimemer through a graph that grows from four
topics to fifteen connected notes. The reader can check sources, compare
dates, try a search, withdraw an example claim and review two notes.
The graph is an illustration. The tour never opens a real graph or calls
a model. It uses no credentials.

## Share one file

From the repository root, run `python3 tour/build.py` or `just tour`.
Send **dist/tour.html** to your colleagues. They can open the file in a
browser with JavaScript enabled, even offline. Only the optional links
to sources and installation instructions need internet access.

Use **Next** and **Back** or the arrow keys. **Home** and **End** jump
to the first and last chapters. The chapter menu lets a presenter skip
ahead. On desktop, use the fullscreen button to present. To return to a
chapter, bookmark its address, for example `tour.html#chapter-5`.

Select a node or a year, or use **Follow a link** below the evidence.
Select a year again to cycle through events in that year. On a small
screen, swipe sideways to explore the larger graphs. The timeline spaces
milestones evenly so nearby dates are legible. The decisions you try
last only in the page. Return to the start or reload to reset them.

## Explore the same graph in 3D

Install the [browser build tools](../README.md#in-a-browser) and Python 3.
From the repository root, build the web bundle and serve it locally.

```bash
just wasm
python3 -m http.server 8090 --bind 127.0.0.1 --directory dist
```

Open [the tour](http://127.0.0.1:8090/tour.html). Use **Explore in 3D**
to open the current chapter and selected node in Bevy. Press **1** for
the graph, **2** for the timeline, **3** for the 3D view and **?** for
controls. Close the window inside the page to continue. The Bevy view
shows the chapter’s initial evidence. Practice answers stay in the
lesson. WebGL2 is required for 3D.

The address `index.html?tour=2&focus=note` opens a checkpoint directly.
The native equivalent is `cargo run -- --tour 2 --focus note`.
The historical year sets each node’s height. For this example the
visualiser uses 1 January as a plotting convention. Only the year is
evidence. The normal visualiser at `index.html` still expects a live
connection.

## Editing the tour

[story.json](story.json) supplies both views. A node or edge first appears
at its numbered chapter. Coordinates keep earlier nodes in place.
[build.py](build.py) embeds the data, script and styles in one page.
Trunk runs it after the browser build. For a static site, serve the
whole bundle at its own origin and link to `/tour.html`. Run
`just test-tour` for the data and page checks and `just check` for the
Rust checks as well.
