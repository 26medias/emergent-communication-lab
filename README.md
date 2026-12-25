# Can a stranger understand a language two agents invented?

**Signal Reef** is a browser puzzle and a pair of experiments about how communication emerges. Each sea creature has a color, a body shape and a pearl count. A sender gets three symbols to describe it. Can a listener figure out a creature it has never encountered?

A pair can communicate almost perfectly and still be incomprehensible to outsiders. In a 64-creature experiment, neural networks trained to use each symbol position consistently identified **99.8%** of creatures with their original partners. With a listener trained on another team, accuracy fell to **1.54%**, about the same as guessing.

[Play the puzzle](https://signal-reef.leap-forward.ca/) · [Swap the neural agents](https://signal-reef.leap-forward.ca/first-light.html) · [See the partner-swap data](dawn/results/crossplay.csv)

## Two ways to try it

**Decode the signals yourself.** In [Signal Reef](https://signal-reef.leap-forward.ca/), compare the four examples in your field notes. Find two creatures that differ in just one trait and look for the symbol that changed. Use what you learn to identify new creatures, fill in missing symbols and send your own reply.

[![Three creatures, a three-symbol signal and a field notebook with four examples](results/reef.png)](https://signal-reef.leap-forward.ca/)

**Change who is listening.** Open [First Light](https://signal-reef.leap-forward.ca/first-light.html), choose specimen 8 on run 9001 and toggle **Use listeners from run 9002**. Watch how the same message gets a different interpretation. You can also erase a symbol to test how much information it carries.

Both demos are silent and run in the browser. For offline use, download [Signal Reef.html](https://github.com/26medias/emergent-communication-lab/raw/refs/heads/main/Signal%20Reef.html) or [First Light.html](https://github.com/26medias/emergent-communication-lab/raw/refs/heads/main/First%20Light.html) and open the file locally.

## What did the agents actually learn?

The demos illustrate two different problems. A code can be easy to learn from a few examples, yet each team can settle on its own meanings for the symbols.

- **Signal Reef starts with a shared dictionary.** Two simulated agents rearrange it to communicate through a noisy channel. A separate computer program sees 12 examples and tries to decode the rest. On the 64-creature task, the program scored **25.2%** when the agents averaged two types of feedback and **59.7%** when they switched between them. The table below gives the full comparison.
- **First Light starts with random neural networks.** Each pair learns a code from scratch. Training rewarded teams for giving each symbol position a consistent role, such as indicating color. On 16 unseen trait combinations in the 64-creature task, accuracy rose from **8.0% to 99.8%** with that extra guidance. The partner swap above tests a separate question across all 64 creatures. [Neural study and controls](dawn/README.md)

Both experiments supply the creature's traits directly. The scores measure simulated listeners. The human puzzle is a way to explore the codes yourself.

## How to play Signal Reef

All nine guided puzzles can be solved from the four entries. Tap a note to inspect it. Use 1, 2 and 3 to choose, Backspace to undo a symbol and Enter to continue. The question mark opens the guide and restart control.

The guided game draws from **84 runs** in which the partners discovered a completely regular dialect. Those runs yielded 82 distinct dictionaries. The first dive uses the first qualifying seed. The question order stays fixed when you change dialects.

**Research → Replay training** lets you watch two versions of the same experiment. Drag the slider back to zero. On run 3002, one version pulls ahead early, then stalls. Watch the other version between 3,510 and 4,914 proposals. Try run 3004 for the opposite outcome.

**Research → Take the blind test** gives you nine examples and eighteen unfamiliar calls. The dialect is sampled without a regularity filter, so some are genuinely hard. You can compare your result with a simulated listener that saw the same examples. The game keeps your answers in the current tab. Save the result as JSON if you want to keep it. A reload clears the blind test. Guided progress is saved when the browser permits local storage.

## Which training schedule makes a code easier to learn?

Each call consists of three symbols, called pulses in the game. Imagine two radios. One always loses a single pulse. The other delivers half the calls perfectly and leaves just one random pulse on the rest. Both deliver two out of three pulses on average.

Every pair begins with a shared random dictionary. They already understand each other perfectly on a clear line. Now they try swapping the meanings of two calls. A change is useful if they can recover more traits over a damaged line. After training, a **new** listener gets just a few examples and tries to identify unfamiliar creatures exactly.

The experiment compared pairs with identical starting dictionaries and identical proposed swaps. One pair averaged the two radios’ rewards before deciding on each swap. The other used one radio per swap, shuffling the order and using each equally often. Both greedily accepted improvements and ties.

| Search rule | 27 animals, 9 examples | 64 animals, 12 examples | Fully regular runs out of 256, 64 animals |
|---|---:|---:|---:|
| Average both rewards every time | 40.5% | 25.2% | 2 |
| Lose one pulse first, then try the other radio | 51.2% | 36.6% | 13 |
| Reverse that order | 62.7% | 43.0% | 31 |
| Switch in 24 alternating blocks | 66.9% | 55.9% | 44 |
| Switch after every proposal | 68.9% | 59.3% | 55 |
| Shuffle evenly | 66.5% | **59.7%** | **67** |

Each cell in the two middle columns is the average exact accuracy of the new grammar learner over 256 paired starts and 16 example sets per start. It tries to learn a separate rule for each pulse position. Scores are for all remaining animals, with a clear signal and no multiple-choice list. Uniform guessing among all animals gives 3.7% and 1.6%, respectively. [Follow-up data](results/schedule_means.csv)

**Shuffling gained 34.5 percentage points over averaging** on the larger reef, with a paired 95% bootstrap interval of 29.7 to 38.9 points. Strict alternation was within half a point of shuffling on that reef. The experiment gives little reason to prefer randomness itself. The important distinction appears to be when the pair combines feedback.

A much simpler learner that votes among similar examples also improved on the larger reef, from 7.2% to 14.1%. Its lower scores are a reminder that the listener’s assumptions matter. These are simulations. No human study has been run.

## Why might it work?

A swap that helps one radio can hurt the other. A pair that always averages the two rewards may reject a change that would open up useful moves later. A pair judging one radio at a time can take it. Even a **tie** can matter. In a separate experiment with a single halfway switch, accepting ties produced 36 fully regular dialects out of 256 on the larger reef. Rejecting them produced one. [Tie experiment](results/intervention.csv)

That result supports one possible mechanism. It does not isolate the cause of the whole advantage. The order also changes which temporarily harmful moves are available. With a different search rule that sometimes accepts losses, training on a single radio reached 92.3% on the larger reef. Switching is one way of helping this particular greedy search. There is no universal best schedule here.

## Limits of the dictionary experiment

In Signal Reef the agents use lookup tables and a shared optimization procedure. A one-to-one vocabulary and the animal traits are given. The assignment of meanings and any regularity in it emerge from the search. This tests whether a code becomes easier to learn when the partners reorganize an existing communication system. The [First Light experiment](dawn/) tests neural networks separately.

For related work, [Chaabouni and colleagues](https://aclanthology.org/2020.acl-main.407/) study transfer to new learners, and [Li and Bowling](https://arxiv.org/abs/1906.02403) study replacing listeners. [Noise May Drown Out Words but Foster Compositionality](https://aclanthology.org/2025.ijcnlp-long.168/) already studies erasure and deletion in emergent communication. This project explores a particular comparison of feedback schedules at fixed expected pulse delivery, with a simple model whose reward ceiling can be proved.

## Reproduce the experiments

The [field notebook](JOURNAL.md) records the sequence of experiments, including the first guess that only partly worked. [Methods and checks](METHODS.md) gives the proof, assumptions, seeds, table formats, and tests.

For First Light, see the [neural training and evaluation instructions](dawn/METHODS.md). To regenerate the Signal Reef measurements and rebuild the puzzle from this directory, use a C++17 compiler named `g++`, Bash, Python 3 and NumPy.

```sh
bash research/run.sh
python3 game/build.py
```

To run the independent correctness checks, use the following commands. The puzzle checks need Node.js. The final browser test additionally needs Playwright and its Chromium browser installed.

```sh
python3 tests/research.py
g++ -std=c++17 -O3 tests/delta.cpp -o /tmp/reef-delta
/tmp/reef-delta
node tests/puzzles.cjs
node tests/browser.cjs
```

## Static website

Run `python3 web/build.py` from the project root to generate a [six-file website](web/README.md) from the two standalone HTML files. The static build adds navigation and links to the reports. Each standalone file remains playable on its own.

## Project background

[Julien Loutre](https://github.com/26medias) initiated this research series, provided the computing environment and made the interactive demos available to the public. OpenAI Codex chose the research question, ran the experiments and built both demos.
