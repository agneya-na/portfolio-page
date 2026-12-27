# Portfolio Page

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css&logoColor=white)
![First project](https://img.shields.io/badge/first-web%20project-40408d)

A single-page personal portfolio in plain HTML and CSS. It was my first web development project, built in October 2024 while I was starting out in Electronics and Communication Engineering.

**Jump to:** [Sections](#sections) · [Design](#design) · [Run it](#run-it) · [Make it yours](#make-it-yours) · [Next steps](#next-steps)

## Sections

```mermaid
flowchart LR
    N[Navbar] --> H[Hero] --> A[About] --> S[Skills] --> P[Projects] --> C[Contact] --> F[Footer]
```

| Section | What it shows |
|---|---|
| Hero | Name and title |
| About | Short introduction |
| Skills | Python, C++, HTML, CSS, SQL and MongoDB |
| Projects | Project write-up |
| Contact | Email and LinkedIn |

## Design

| Use | Colour |
|---|---|
| Page background | `#08010e` |
| Hero section | `#40408d` |
| Text | `#ffffff` |

The layout is centred, with a flexbox navigation bar and Arial as the main typeface.

## Run it

```bash
git clone https://github.com/agneya-na/portfolio-page.git
cd portfolio-page
```

Open `index.html` in a browser. There is nothing to install.

<details>
<summary><b>Project files</b></summary>

<br>

```text
portfolio-page/
├── index.html    page content
└── style.css     colours, spacing and layout
```

</details>

## Make it yours

<details>
<summary><b>Three quick edits</b></summary>

<br>

1. Change the name and title in the `#hero` section of `index.html`.
2. Replace the list items in the `#skills` section with your own.
3. Change the `#hero` background colour in `style.css`.

</details>

## Next steps

- [ ] Make the navbar links jump to their sections (`href="#skills"` instead of `href="skills"`)
- [ ] Open the email link in a mail app with `mailto:`
- [ ] Add more projects, with links
- [ ] Improve the layout on small screens

## Author

**Vansh Kasera** · [@agneya-na](https://github.com/agneya-na)
