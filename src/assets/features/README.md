# Home page feature illustrations

Drop an image here named after a feature's slug and it appears next to that
feature on the home page; no code change needed. Until then the feature shows a
placeholder with its icon.

Formats: `.webp` (preferred), `.avif`, `.png`, `.jpg`, `.svg`, `.gif`, `.mp4` (silent loop).
The slot is 4:3 and the image is fitted inside it (`object-fit: contain`), so a
transparent background works best.

| Feature                  | File name              |
| ------------------------ | ---------------------- |
| Motor effort heatmap     | `effort.mp4`           |
| Drive it your way        | `drive.mp4`            |
| See it live              | `live-view.mp4`        |
| Poses & animations       | `poses.webp`           |
| Hardware configuration   | `hardware-config.webp` |
| Robocar                  | `any-robot.mp4`        |
| Open & portable          | `open-portable.webp`   |

Slugs are set in `src/constants/home/features.ts`.
