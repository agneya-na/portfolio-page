# Vansh Kasera: Portfolio

[![Live site](https://img.shields.io/badge/live-GitHub%20Pages-222222?logo=github)](https://agneya-na.github.io/portfolio-page/)
![JavaScript](https://img.shields.io/badge/JavaScript-no%20framework-F7DF1E?logo=javascript&logoColor=black)
![three.js](https://img.shields.io/badge/three.js-r128-000000?logo=threedotjs)

My chips, boards, and research are things you can take apart in the browser. It opens with a short 3D story: you scroll through the wires of my own 16-bit ALU, from the dark to the light.

### [Open the site →](https://agneya-na.github.io/portfolio-page/)

[![My name above a 3D view of my 16-bit ALU under an eclipse](card.png)](https://agneya-na.github.io/portfolio-page/)

## Things to try

| Section | What you can do |
|---|---|
| **Opening** | Scroll through a chip: a signal wakes it, one wrong gate darkens it, and a check brings the light back |
| **Layouts** | Turn five layouts in solid metal, pull their layers apart, and hide any layer |
| **OpenLEC** | Run the whole flow on your own Verilog and UPF: power intent, isolation, retention, equivalence, estimates, and optimization |
| **Build a chip** | Step a 4-bit ALU from Verilog to signoff, then flip bits in a working 16-bit ALU |
| **Circuits** | Compare five designs on one power scale and filter a noisy heartbeat |
| **Boards** | Pick a day and time and see whether the Twilight lamp is on, or key Morse code |
| **Research** | Land ammonia on a gas sensor and watch a memtranstor draw a butterfly |

## How it is built

```mermaid
flowchart LR
    A[Layout screenshots] -->|traced by layer| L[layouts.js, wires.js]
    K[KiCad boards] -->|tracks, pads, parts| B[boards.js, parts3d.js]
    L --> V[viewer.js]
    B --> V
    V --> M[main.js]
    O[OpenLEC wheel, Pyodide, Yosys] --> W[lec-worker.js]
    W --> E[lec.js]
    E --> P
    S[bench.js] --> P[index.html]
    M --> P
    X[void.js] --> Y[story.js]
    L --> D[chip3d.js]
    D --> V
    D --> Y
    Y --> P
```

There is no framework and no build step. `trace.html` reads a layout picture and finds each wire in it. Where an upper layer hides a wire, it joins the visible ends. The result, `wires.js`, is what the page loads and builds in solid metal. The story draws about 27,000 of these boxes with shadows, reflections, soft focus, and glow, all in one page without extra libraries. Every scene runs only while it is on screen, starts only when you come near it, and drops its resolution on slow graphics cards. If your system asks for reduced motion, the page stands still and offers a button to play the story.

<details>
<summary><b>Files</b></summary>

<br>

| File | What it holds |
|---|---|
| `index.html` | Page content and styles |
| `viewer.js` | A small 3D viewer built on three.js |
| `wires.js`, `chip3d.js` | Every wire of the layouts, and the code that unpacks them |
| `chips.js`, `trace.html` | The layout pictures, and the tool that makes `wires.js` from them |
| `story.js` | The scroll-driven opening |
| `void.js` | The eclipse and the smoke between sections |
| `main.js` | Chips, boards, the lamp, the ALU, and the gas sensor |
| `bench.js` | The heartbeat filter and the memory elements |
| `lec.js`, `lec-worker.js` | The editors and stages, and the worker that runs OpenLEC |
| `lec-examples.js` | The designs, netlists, and power intent behind the examples |
| `openlec-0.2.2-py3-none-any.whl` | OpenLEC 0.2.2, built from its `main` branch |
| `layouts.js` | Shapes of the full-custom layouts |
| `boards.js`, `parts3d.js` | Board geometry and part shapes |

</details>

<details>
<summary><b>How OpenLEC runs in a browser</b></summary>

<br>

[OpenLEC](https://github.com/agneya-na/OpenLEC) is a Python package that writes Yosys scripts and reads the results. Here, Python runs through Pyodide and Yosys runs through YoWASP, both compiled to WebAssembly. A small bridge in `lec-worker.js` hands each script to Yosys inside the same tab. Every stage is OpenLEC's own code, unchanged.

- Nothing is uploaded. The Verilog stays in the tab.
- The engine loads only after you press **Run OpenLEC**.
- Timing and power are rough estimates here. With Liberty files and OpenSTA installed, OpenLEC measures them.
- It needs a browser from 2025 or later.

</details>

<details>
<summary><b>How the pieces were checked</b></summary>

<br>

- The page's ALU gives the same results as `alu_16bit.v` on 420 test cases.
- The lamp uses the equations from the Twilight firmware, and its times match the project report.
- The numbers for the 4-bit ALU come from its Genus and Innovus reports.

</details>

## Run it locally

```bash
git clone https://github.com/agneya-na/portfolio-page.git
cd portfolio-page
python3 -m http.server
```

Then open <http://localhost:8000>.

## Credits

- [three.js](https://threejs.org/), MIT License
- [Yosys](https://github.com/YosysHQ/yosys) through [YoWASP](https://yowasp.org/), ISC License
- [Pyodide](https://pyodide.org/), Mozilla Public License 2.0
- [Pydantic](https://github.com/pydantic/pydantic), MIT License
- [Archivo](https://fonts.google.com/specimen/Archivo) by Omnibus-Type, SIL Open Font License
- Some part shapes come from the [KiCad 3D model library](https://github.com/KiCad/kicad-packages3D), CC BY-SA 4.0
- The Twilight lamp was a team project of three

## Contact

**Vansh Kasera** · [kasera.vansh.943@gmail.com](mailto:kasera.vansh.943@gmail.com) · [LinkedIn](https://www.linkedin.com/in/kaseravansh) · [@agneya-na](https://github.com/agneya-na)
