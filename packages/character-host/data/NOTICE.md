# Built-in meme database

`memes.db` is the built-in meme snapshot from
[astrbot_plugin_memewiki](https://gitee.com/in1t1a1/astrbot_plugin_memewiki),
licensed under the MIT License.

- Source data: cnmeme.wiki public meme entries.
- Snapshot built at: 2026-10-30.
- Entries: 6684.
- Schema: `memes(title, slug, tags, usage, origin, other, summary)`.

The database is used as a local, offline-first lookup source. When a term is
not present, the character falls back to the online GengWiki and CNMeme
sources.
