import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { diffLines } from "diff";
import chalk from "chalk";
import { Command } from "commander";

const program = new Command();

class Groot {
  constructor(repoPath = ".") {
    this.repoPath = path.join(repoPath, ".groot");
    this.objectPath = path.join(this.repoPath, "objects");
    this.headPath = path.join(this.repoPath, "HEAD");
    this.indexPath = path.join(this.repoPath, "index");
  }

  async init() {
    await fs.mkdir(this.objectPath, { recursive: true });
    try {
      await fs.writeFile(this.headPath, "", { flag: "wx" }); // wx: open for writing ,fails if file exist
      await fs.writeFile(this.indexPath, JSON.stringify([]), { flag: "wx" });
      process.stdout.write(chalk.green("Initialized empty Groot repository !"));
    } catch (e) {
      console.error(chalk.yellow("Groot already initialized."));
    }
  }

  hashObject(content) {
    return crypto.createHash("sha1").update(content, "utf-8").digest("hex");
  }

  async add(fileToBeAdded) {
    const fileData = await fs.readFile(fileToBeAdded, { encoding: "utf-8" });
    const fileHash = this.hashObject(fileData);
    const newFileHashObjPath = path.join(this.objectPath, fileHash);
    await fs.writeFile(newFileHashObjPath, fileData);
    await this.updateStagingArea(fileToBeAdded, fileHash);
    console.log(chalk.green("Added "), chalk.cyan(fileToBeAdded));
  }

  async updateStagingArea(filePath, fileHash) {
    const index = JSON.parse(
      await fs.readFile(this.indexPath, { encoding: "utf-8" })
    );
    const existingIndex = index.findIndex((item) => item.path === filePath);
    if (existingIndex !== -1) {
      index[existingIndex].hash = fileHash;
    } else {
      index.push({ path: filePath, hash: fileHash });
    }
    await fs.writeFile(this.indexPath, JSON.stringify(index));
  }

  async commit(message) {
    const index = JSON.parse(
      await fs.readFile(this.indexPath, { encoding: "utf-8" })
    );
    const currentHead = await this.getCurrentHead();

    const commitData = {
      message,
      files: index,
      timeStamp: new Date().toISOString(),
      parent: currentHead,
    };

    const commitHash = this.hashObject(JSON.stringify(commitData));
    const commitPath = path.join(this.objectPath, commitHash);
    await fs.writeFile(commitPath, JSON.stringify(commitData));
    await fs.writeFile(this.headPath, commitHash); // update head to point on new commit
    await fs.writeFile(this.indexPath, JSON.stringify([])); //clear the staging area
    console.log(
      chalk.green("Commit successfully created : "),
      chalk.yellow(commitHash)
    );
  }

  async getCurrentHead() {
    try {
      return await fs.readFile(this.headPath, { encoding: "utf-8" });
    } catch (e) {
      return null;
    }
  }

  async log() {
    let currentHead = await this.getCurrentHead();

    while (currentHead) {
      const commitData = JSON.parse(
        await fs.readFile(path.join(this.objectPath, currentHead), {
          encoding: "utf-8",
        })
      );
      console.log(chalk.yellow(`---------------------\n`));
      console.log(
        chalk.yellow(`Commit: ${currentHead}`) +
          `\n` +
          chalk.dim(`Date: ${commitData.timeStamp}`) +
          `\n\n${commitData.message}\n\n`
      );

      currentHead = commitData.parent;
    }
  }

  async showCommitDiff(commitHash) {
    const commitData = JSON.parse(await this.getCommitData(commitHash));
    if (!commitData) {
      console.log(chalk.red("Commit not found"));
      return;
    }

    console.log("Changes in the last commit are: ");
    for (const file of commitData.files) {
      console.log(chalk.cyan(`File: ${file.path}`));
      const fileContent = await this.getFileContent(file.hash);
      console.log(fileContent);
      if (commitData.parent) {
        const parentCommitData = JSON.parse(
          await this.getCommitData(commitData.parent)
        );
        const parentFileContent = await this.getParentFileContent(
          parentCommitData,
          file.path
        );
        if (parentFileContent !== undefined) {
          console.log("\nDiff:");
          const diff = diffLines(parentFileContent, fileContent);

          diff.forEach((part) => {
            if (part.added) {
              process.stdout.write(chalk.green("++" + part.value));
            } else if (part.removed) {
              process.stdout.write(chalk.red("--" + part.value));
            } else {
              process.stdout.write(chalk.grey(part.value));
            }
          });
          console.log(); // new line
        } else {
          console.log(chalk.green("New file in this commit"));
        }
      } else {
        console.log(chalk.green("First commit"));
      }
    }
  }

  async getParentFileContent(parentCommitData, filePath) {
    const parentFile = parentCommitData.files.find(
      (file) => file.path === filePath
    );
    if (parentFile) {
      // get the file content from the parent file and return the content
      return await this.getFileContent(parentFile.hash);
    }
  }
  async getCommitData(commitHash) {
    const commitPath = path.join(this.objectPath, commitHash);
    try {
      return await fs.readFile(commitPath, { encoding: "utf-8" });
    } catch (error) {
      console.log(chalk.red("Failed to read the commit data"), error);
      return null;
    }
  }

  async getFileContent(fileHash) {
    const filePath = path.join(this.objectPath, fileHash);
    const fileContent = await fs.readFile(filePath, { encoding: "utf-8" });
    return fileContent;
  }

  async status() {
    try {
      const index = JSON.parse(
        await fs.readFile(this.indexPath, { encoding: "utf-8" })
      );

      console.log(chalk.cyan("On branch ") + chalk.green("main"));

      if (index.length === 0) {
        console.log(chalk.dim("\nnothing to commit, working tree clean"));
      } else {
        console.log(chalk.green("\nChanges to be committed:"));
        console.log(chalk.dim('  (use "groot commit <message>" to commit)'));

        index.forEach((file) => {
          console.log(chalk.green(`        new file:   ${file.path}`));
        });
      }
      console.log();
    } catch (error) {
      console.error(chalk.red(`✗ Error reading status: ${error.message}`));
    }
  }
}

// Configure the program
program
  .name("groot")
  .description("A simple Git-like version control system")
  .version("1.0.0");

// Initialize command
program
  .command("init")
  .description("Initialize a new Groot repository")
  .action(async () => {
    const groot = new Groot();
    await groot.init();
  });

program
  .command("add")
  .description("Add file to staging area")
  .argument("<file>", "file to add")
  .action(async (file) => {
    try {
      const groot = new Groot();
      await groot.add(file);
    } catch (error) {
      console.error("Error:", error.message);
    }
  });

program
  .command("commit")
  .description("Commit staged changes")
  .argument("<message>", "commit message")
  .action(async (message) => {
    try {
      const groot = new Groot();
      await groot.commit(message);
    } catch (error) {
      console.error("Error:", error.message);
    }
  });

program
  .command("log")
  .description("Show commit history")
  .action(async () => {
    try {
      const groot = new Groot();
      await groot.log();
    } catch (error) {
      console.error("Error:", error.message);
    }
  });

program
  .command("diff")
  .description("Show changes in a commit")
  .argument("<commit-hash>", "commit hash to show diff for")
  .action(async (commitHash) => {
    try {
      const groot = new Groot();
      await groot.showCommitDiff(commitHash);
    } catch (error) {
      console.error("Error:", error.message);
    }
  });

program
  .command("status")
  .description("Show repository status")
  .action(async () => {
    const groot = new Groot();
    await groot.status();
  });

  
program.parse(process.argv);

// If no command provided, show help
if (!process.argv.slice(2).length) {
  program.help();
}
