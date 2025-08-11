# Groot — A Mini Git-like Version Control System

**Groot** is a lightweight, Git-inspired version control system built in Node.js.  
It implements core Git functionalities such as repository initialization, staging, committing changes, logging history, and viewing file differences — powered by **SHA-1 hashing** for commit integrity.

## Features

- **`init`** — Initialize a new Groot repository.
- **`add <file>`** — Stage files for commit.
- **`commit <message>`** — Commit staged changes with a unique SHA-1 hash.
- **`log`** — Display commit history with timestamps.
- **`diff <commit-hash>`** — Show file changes for a specific commit.
- **`status`** — View current branch and staging status.

## Installation & Usage

```bash
# Clone this repository
git clone https://github.com/yourusername/groot-vcs.git
cd groot-vcs

# Install dependencies
npm install

# Run commands
node groot.mjs init
node groot.mjs add sample.txt
node groot.mjs commit "First commit"
node groot.mjs log
node groot.mjs diff <commit-hash>
node groot.mjs status
```

## Example

```bash
node groot.mjs init
# Initialized empty Groot repository!

node groot.mjs add file.txt
# Added file.txt

node groot.mjs commit "Initial commit"
# Commit successfully created: cfa0f95523bc36a47b09ec1efc74e517b9960ff0
```

## Screenshots

![Groot CLI Screenshot 1](./assets/pic1.png)
![Groot CLI Screenshot 2](./assets/pic2.png)
![Groot CLI Screenshot 3](./assets/pic3.png)

## Tech Stack

- **Node.js** — JavaScript runtime
- **FS (File System)** — File and directory operations
- **Readline** — Command-line input handling
- **Crypto (SHA-1)** — Commit hash generation
- **Chalk** — Terminal styling

## Why Groot?

This project is a learning exercise to understand how Git works internally — from hashing and staging to commit storage and diff generation. It demonstrates skills in system design, hashing algorithms, file I/O, and CLI application development.
