# First Light · methods

## Architecture and communication

[train.py](train.py) trains independent sender and receiver networks jointly. Each has a dense 3q → 32 → 3q map with tanh activation and biases, using 617 parameters when q = 3. A known trait is one-hot and an unknown trait is uniform over q values. Each network sees all of its inputs. The sender has three independent q-way softmax outputs conditional on the whole prompt. Their product gives the probability of every call. The receiver receives three one-hot blocks for the symbols, with a zero block for erasure. It has three q-way classification heads.

Let P be the matrix of call probabilities given prompts, R the stochastic matrix mapping calls to possible received packets and L the matrix of the listener’s log probabilities for each trait value for each packet. The expected log probabilities are P × (R × L). Take the negative mean for the specified target traits. The two-trait setup multiplies the known labels by 3/2 before averaging across three outputs, giving the two known traits equal weight and the unknown trait zero weight. The uniform-target control scores all three and gives the unknown trait a uniform target. Its weighting of the known terms therefore also changes.

This marginalizes the exact discrete sampling distribution. The receiver is evaluated separately on every possible discrete packet. It cannot see P, soft embeddings, target IDs or information about the training example outside its packet. Learning still uses joint gradients. Evaluation takes the mode of each pulse and the mode of each guessed trait with no sampling. An exact hit requires three correct traits. Complete-animal probes, including replay snapshots, are evaluated after the last parameter update.

## Data

There are q³ complete animals. One base-q digit selects each trait. The reference test set always contains q² animals. A balanced split hides triples whose independently relabeled values sum to zero modulo q. Every trait pair still appears in the remaining triples. A blocked split instead hides a random matching between the first two traits for every value of the third. This produces q forbidden pairings.

Partial prompts are unique projections of the visible triples. In a blocked world each two-trait training set contains 3q² − q prompts. No prompt in this set contains three specific values. Single-trait practice has 3q prompts. When a run trains exclusively on partial prompts, both reference subsets are new combinations of all three traits. For full-exposure controls both subsets are in training. These distinctions apply to the raw fields named seen and hidden.

## Radios

Five underlying matrices are used. Clear delivers all three symbols. For all other radios there is one third intact practice, followed in the remaining two thirds of cases by the indicated channel from the [first experiment](../METHODS.md). Blackout loses everything one third of those times. Gaps loses one uniformly chosen symbol. Fragments loses two uniformly chosen positions half the time and otherwise loses nothing. Mix averages gaps and fragments. Shuffle uses each of those last two matrices on exactly half the optimizer steps, in a random order. All damaged conditions deliver 7/3 symbols per call on average over training. The gaps condition is the main example in the report, chosen after the pilot. All radios are in the tables.

## Optimization and extra rules

All main runs use full-batch Adam, learning rate 0.025, for 600 updates. The exploration bonus is the sender’s conditional entropy of the full call divided by three. Its multiplier declines linearly from 1 to zero by update 498. The ordinary baseline, full and plainpairs controls have no exploration bonus. The mixed treatment assigns half of the task weight to complete prompts and half to partial prompts. Two-stage treatments change from one to the other at update 300. In the alternating treatment they switch every step. The global entropy schedule runs across both stages.

For the consistency experiment, form every unordered pair of two-trait prompts with the same missing trait and exactly one differing known trait. Let p and p′ be the sender's distributions at position j for such a pair. Define its movement at j as half their squared Euclidean distance. For each changed trait i and pulse j let Mᵢⱼ be mean movement for all comparisons changing i. All training inputs and labels here come from the allowed partial prompts.

For a three-component vector v define overlap(v) = v₁v₂ + v₁v₃ + v₂v₃. The full extra loss is

    5 × (mean overlap of rows of M + mean overlap of columns of M).

The row term discourages one trait from moving many positions. The column term discourages multiple traits from competing for one position. This is explicit supervision of the desired organization. Every permutation of the positions and symbols has the same status. The communication loss is still necessary because a constant sender can also have zero overlap.

The row and column controls use their respective term alone. The local control averages overlap over individual movement vectors before grouping. The movement control instead adds 0.05 times the mean sum of the three movements. The scrambled control randomly permutes the changed-trait labels across comparisons, preserving the counts in each group. The same labels apply throughout a run. These settings were chosen after pilots on seeds 31–38. This was exploratory work with fresh cohorts for each major comparison.

## Cohorts and files

| Output prefix in results | Starts | Purpose |
|---|---:|---|
| q3, q4 | 7001–7128 | Nine training treatments, balanced split |
| latin, blocked | 8001–8128 | Two holdout patterns, six ways to combine the tasks, q = 4 |
| roles3, roles4 | 9001–9128 | Seven consistency treatments, blocked split |
| roles5, roles6 | 10001–10064 | Free choice and full role pressure at larger sizes |

Each includes all six radio conditions. Initial parameters, radio orders and splits are paired within a cohort. NumPy’s default generator uses the run seed for weights, the seed plus one million for the balanced split, two million for shuffled radios, three million for blocked pairings and four million for scrambled labels. Every JSONL record stores hard calls in animal order and receiver answers in intact call order. Saved weights and snapshots are present for the first 12 seeds of the selected 27-animal treatments. Input matrices use one row per input coordinate. A model’s four arrays are the first weight matrix, first bias, output weight matrix and output bias.

- [means.csv](results/means.csv) reports exact scores by reference subset and over all animals. Vocabulary counts distinct calls on complete animals. Reachable test is the fraction of reference test animals the listener can produce with any intact call. Regular senders have a one-to-one dictionary in which each pulse exactly determines a different trait.
- [contrasts.csv](results/contrasts.csv) uses 5,000 paired bootstrap resamples of starts and percentile intervals. These are unadjusted descriptive 95% intervals. Proportions range from zero to one. The unit of replication is the start. Animals and partner swaps within a start are dependent.
- [crossplay.csv](results/crossplay.csv) covers every ordered pair of distinct starts for the same size, radio and full consistency objective. All animals are used. The six final columns count the ordering of traits in perfectly communicating regular dictionaries. Zero denotes coat, one denotes body and two denotes pearls.
- [run.json](results/run.json), [followup.json](results/followup.json) and [roles.json](results/roles.json) contain execution metadata. The GPU allocator was capped at 20% of device memory. Its peak counts only PyTorch tensor allocations.

## Reproduction

The published results used Python 3.12.4, NumPy 1.26.4, PyTorch 2.8.0+cu128 and one NVIDIA GeForce RTX 3080. From the project root, regenerate results with the commands below. They replace the local numerical outputs. CPU also works by substituting cpu for cuda. Floating-point trajectories can vary with hardware and versions.

```sh
python dawn/train.py --device cuda
python dawn/train.py --device cuda --followup
python dawn/train.py --device cuda --roles
python dawn/analyze.py
python dawn/crossplay.py
python dawn/build.py
python dawn/check.py
```

For a separate reproduction, append `--out PATH` to each training command, using the same new directory for all three, then run `python dawn/repeat.py PATH`. The check fills missing metadata flags from earlier treatments with their defaults. It compares all records, including hard predictions, available weights and snapshots. It excludes wall time. CPU pilots are available via `train.py --pilot`, `pilot.py`, `linearity.py`, `practice.py`, `only.py`, `skip.py`, `local.py` and `grouped.py` in this directory. Early scripts used the same split for every channel within a start.

The optional browser checks require Node.js, Playwright and Chromium.

```sh
node tests/dawn.cjs
python dawn/check.py results/screens/guesses.json
```

The tests check actual browser inference for all 27 animals, 12 starts, two treatments and four erasure settings. They also exercise guest listeners, run selection, keyboard controls and four screen sizes. The numerical audit checks direct expected losses and gradients against the factorized implementation, input visibility, the mask channel and isolation of batched optimization. No human study has been conducted.
