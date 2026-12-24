# Signal Reef

**Can a stranger pick up a private language from a handful of examples?**

**[Play Signal Reef](https://signal-reef.leap-forward.ca/)** · **[Try First Light](https://signal-reef.leap-forward.ca/first-light.html)**

The calls are visual and silent. Both experiences run in your browser without an account. For offline play, download [Signal Reef.html](https://github.com/26medias/signal-reef/raw/refs/heads/main/Signal%20Reef.html) or [First Light.html](https://github.com/26medias/signal-reef/raw/refs/heads/main/First%20Light.html) and open the file locally.

![Three sea creatures beneath a three-pulse call, with a field notebook of confirmed examples](results/reef.png)

## First Light · the neural experiment

In the follow-up, both partners begin with random weights. Neither has a dictionary. [Open First Light](https://signal-reef.leap-forward.ca/first-light.html) to send an unfamiliar creature through two trained teams, erase a pulse or switch their listeners. The neural networks run in the file. The [second report](dawn/README.md) covers the 35,328 training runs and the limits of what they learned.

## Take a dive

Two simulated partners worked out a way to talk about sea creatures. You take one partner’s place. Compare the four entries in your field notes, pick a caller, recover incomplete calls and finally send a reply. All nine puzzles can be solved from those four entries. Tap a note to inspect it. Use 1, 2 and 3 to choose, Backspace to undo a pulse and Enter to continue. The question mark opens the guide and restart control.

The guided game draws from **84 runs** in which the partners discovered a completely regular dialect. Those runs yielded 82 distinct dictionaries. The first dive uses the first qualifying seed. The question order stays fixed when you change dialects.

**Research → Replay training** lets you watch two versions of the same experiment. Drag the slider back to zero. On run 3002, one version pulls ahead early, then stalls. Watch the other version between 3,510 and 4,914 proposals. Try run 3004 for the opposite outcome.

**Research → Take the blind test** gives you nine examples and eighteen unfamiliar calls. The dialect is sampled without a regularity filter, so some are genuinely hard. You can compare your result with a simulated listener that saw the same examples. The game keeps your answers in the current tab. Save the result as JSON if you want to keep it. A reload clears the blind test. Guided progress is saved when the browser permits local storage.

## The experiment

Imagine two radios. One always loses a single pulse. The other delivers half the calls perfectly and leaves just one random pulse on the rest. Both deliver two out of three pulses on average.

Every pair begins with a shared random dictionary. They already understand each other perfectly on a clear line. Now they try swapping the meanings of two calls. A change is useful if they can recover more traits over a damaged line. After training, a **new** listener gets just a few examples and tries to identify unfamiliar creatures exactly.

The most interesting result came from a follow-up. I gave two pairs identical starting dictionaries and identical proposals. One pair averaged the two radios’ rewards before deciding on each swap. The other used one radio per swap, shuffling the order and using each equally often. Both greedily accepted improvements and ties.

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

## What the project tests

The agents are tiny lookup tables with a shared optimization procedure. A one-to-one vocabulary and the animal traits are given. The assignment of meanings and any regularity in it emerge from the search. There is no neural network, perception problem or interaction with real animals. The result is about reorganizing an existing communication system. Whether people can learn these dialects is the question the blind test leaves open.

For related work, [Chaabouni and colleagues](https://aclanthology.org/2020.acl-main.407/) study transfer to new learners, and [Li and Bowling](https://arxiv.org/abs/1906.02403) study replacing listeners. [Noise May Drown Out Words but Foster Compositionality](https://aclanthology.org/2025.ijcnlp-long.168/) already studies erasure and deletion in emergent communication. This project explores a particular comparison of feedback schedules at fixed expected pulse delivery, with a simple model whose reward ceiling can be proved.

## Reproduce it

The [field notebook](JOURNAL.md) records the sequence of experiments, including the first guess that only partly worked. [Methods and checks](METHODS.md) gives the proof, assumptions, seeds, table formats, and tests.

The game is ready to play. To regenerate the measurements and rebuild the single file from this directory, use a C++17 compiler named `g++`, Bash, Python 3 and NumPy.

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
