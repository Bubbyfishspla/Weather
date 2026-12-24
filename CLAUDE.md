# Working on Weather DX

**Read [GUIDE.md](GUIDE.md) before you change anything.** It says what the app is, which file to open for each kind of change, where the data comes from, the traps, how to test and publish, and what the owner has decided.

**A pull request that changes the app also updates GUIDE.md.** The table at its top says which parts to check.

These hold even for a change of one line. The reasons are in the guide.

- A push to `main` goes live on both sites and makes an iPhone release. Work on a branch, open a pull request, and merge only on the owner's own yes.
- Raise `V` in `sw.js` whenever a file listed there changes.
- Plain HTML, CSS and JavaScript. No build step, no framework, no packages outside `tests/`.
- Put every outside text through `esc()`, and never let missing or old data read as clear, good or safe to fly.
- Run `npm test` in `tests/` before a push.
- The repository is public: no names, addresses, keys or home locations in code, commits or pull requests.
