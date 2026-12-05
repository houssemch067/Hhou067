# DentaGest DZ

Dental practice app for Algerian dentists (French UI, usage guide in French and Arabic), plus its
Instagram marketing (@dentagest_dz).

**Read `docs/HANDOFF.md` first.** When the owner just says « read » (or « read docs/handoff »), read the whole of `docs/HANDOFF.md` — start with « ▶ Start here » in section 000 — then summarise the current state and the decisions waiting for him. When the owner says « remember », read the section « ACCESS — what Claude can reach and do » at the top of `docs/HANDOFF.md` (then the rest of the file), and summarise in a few lines what you can access and do (services, deploys, generation tools, limits) and what needs his OK. It holds the full current state:
- the deploy procedure
- Instagram and Metricool IDs
- the content calendar
- the running Meta ads and their exact audience
- the giveaway
- open to-dos

Key rules:
- The app is `dentagest-dz/index.html` (single file). The Worker is `dentagest-dz/server.js`. Static files are in `dentagest-dz/public/`.
- Deploy with `python3 dentagest-dz/deploy.py` (check first with `--check`). **Ask the owner before any live deploy.**
- Never write secrets (admin code, PEPPER, passwords) in the repo.
- Meta ads: never use Advantage+ audience. Keep the "Dentistes & cabinets DZ" targeting. **Never start or raise ad spend without the owner's explicit OK on the amount.**
- Instagram content: French, with Darija for wider reach. Aim at dentists, not patients. Post at 10:00 and 18:00 Africa/Algiers.
- Only claim app features that really exist (check `index.html` first).
- Before any deploy, run the Playwright tests in `dentagest-dz/tests/` (see its README).
- Don't offer extra free-trial days (the owner refused on 1 Dec 2026).
- The owner usually writes in English or French. Answer in the language they use.
