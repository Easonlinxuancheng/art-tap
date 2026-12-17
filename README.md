# Art Tap

An interactive art website exploring Batik and Flower Arrangement, built with plain HTML, CSS, and JavaScript.

Repository: [Easonlinxuancheng/art-tap](https://github.com/Easonlinxuancheng/art-tap).

## MacBook 本地开发

此副本在 `codex/mac-integration` 上，已经接好 [首页](index.html)、[蜡染](batik/index.html) 和 [花艺](flower/index.html)。直接打开首页即可查看，或在本目录按下方 Preview 的说明启动本地服务。切换到单独的团队分支会改变文件列表。日常迭代先保留当前分支，未经明确要求不推送、不上线、不动 `main`。

查看 [蜡染开发说明](batik/README.md) 和 [花艺开发说明](flower/README.md)。完整交接记录在仓库上层的 `HANDOFF.md`，海报、表格和历史备份也在仓库之外。

## Branches and team ownership

| Branch | Scope | Files |
| --- | --- | --- |
| `main` | Stable integration baseline | Updated only through the team's integration workflow |
| `homepage-eason` | Eason's exhibition homepage and integration entry points | `index.html`, `css/global.css`, `js/main.js`, `assets/homepage/`, this README |
| `batik` | Playable Batik workshop for Group A | `batik/`, including its own README |
| `codex/mac-integration` | Local integrated workspace | Homepage, `batik/`, playable `flower/` and `404.html` |

Homepage and Batik commits are independent changes from the shared baseline. Both are parents of the local integration commit. The Flower implementation in this snapshot matches the published version. Compare it with Group B's code before importing any separate changes.

## Homepage files

```text
index.html                 Exhibition homepage and two section links
css/global.css             Design tokens and scoped homepage styles
js/main.js                 Independent homepage enhancements
assets/homepage/            Local SVG illustrations and favicon
```

The entry links are `batik/index.html` and `flower/index.html`. Each module uses its own styles and scripts.

## Preview

Open `index.html` directly in a browser, or serve the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/. All artwork is local and fonts have system fallbacks. There is no build step.

## Integration contract

- Preserve `batik/index.html` and `flower/index.html`. These relative links work under a repository subpath, including GitHub Pages.
- Each team owns its HTML, CSS, JavaScript, assets, and module documentation inside its section directory. A section's home link is `../index.html`.
- The homepage body uses `.art-home`; its CSS selectors use `.at-` names. `js/main.js` creates no global variables. Module pages do not need to load the homepage files.
- Shared design tokens have an `--at-` prefix. `css/global.css` contains no unscoped element reset. Apply `art-home` only to the homepage.
- Over HTTP, a normal section click checks the target with a bounded HEAD request. A confirmed 404/410 shows the preparation dialog. Once a module exists, navigation works automatically. Native links remain available on `file://`, with JavaScript disabled, and for modified clicks.
- Use a static server without SPA fallback: unknown paths should return 404, not the homepage.
- Keep module-specific documentation in its module folder to avoid conflicting root README edits.
- Review and integrate the branches before changing `main`. Branch publication does not deploy a live website.

## Verification

The homepage was checked at 320, 390, 768, 1024, and 1440px widths, including assets, keyboard navigation, reduced motion, unavailable-section dialogs, and existing-section navigation. The page remains readable without JavaScript. See the Batik branch's module README for game behavior and its verification.
