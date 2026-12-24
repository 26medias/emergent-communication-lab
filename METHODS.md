# Signal Reef · methods and checks

The [short report](README.md) gives the main result. The [notebook](JOURNAL.md) separates the pilot, first comparison and two follow-ups. These are exploratory simulations, with fresh seeds for each follow-up. The project makes no priority claim.

## What the agents know

There are three independent traits and three positions in a call. Each takes one of q values. The world contains every one of the N = q³ possible animals with equal probability. The two sizes are 27 and 64. An animal number is its three digits in base q. In the illustrated 27-animal world these digits select coat, body and number of pearls minus one. The larger world is used for simulation only.

The **sender** looks up an animal and emits three symbols. A uniformly shuffled bijection initializes its dictionary. The **receiver** has recorded every clean call paired with its animal. It sees which pulse positions survived, retrieves all matching entries and samples one uniformly. This is the posterior under the uniform prior. It can guess a different animal on identical damaged calls. Its expected reward is the number of correct traits, averaged exactly over the animals, erasures and receiver draws.

The partners share updates immediately. A candidate update exchanges the meanings of two distinct calls. This is a direct search over a common dictionary. It assumes perfect coordination on intact messages, a known feature representation and an ideal memory. No one assigns particular pulses to traits or rewards a specific grammar. There is no private neural state, no learning from pixels and no cost for refreshing the receiver’s table.

## Radios and an exact ceiling

Write K for the number of pulses delivered. The surviving positions are chosen uniformly given K. All three radios have mean K equal to two. For a uniform input each therefore conveys 2 log₂ q bits about the animal, counting the visible erasure pattern as part of the received signal. Given K, there are exactly q^(3−K) animals left. Rewarding exact reconstruction would give the same expected score to every dictionary within a radio. The expected exact scores can differ **between** radios.

| Radio | Distribution of K | Probability a given pair survives | Probability all three survive |
|---|---|---:|---:|
| Blackout | 0 with probability 1/3, otherwise 3 | 2/3 | 2/3 |
| Gaps | Always 2 | 1/3 | 0 |
| Fragments | 1 or 3 with equal probability | 1/2 | 1/2 |

**Why 2 + 1/q is the maximum expected number of correct traits.** Encode the three traits in a vector Y of three concatenated one-hot blocks. Given the observed call positions S, the true animal and sampled answer are independent draws from the same conditional distribution. Their expected number of matching traits is the squared length of the conditional mean of Y, averaged over observations. The unconditional mean contributes 3/q and the centered vector has total variance 3(1 − 1/q).

For a uniform random call, choose an orthonormal basis for each pulse consisting of a constant and q − 1 zero-mean functions. Products of these basis functions over the three independent positions form an orthonormal basis for each component of Y. Conditional averaging removes every term using a hidden position. Orthogonality lets us add the surviving squared coefficients. Let V₁, V₂, V₃ be the total squared coefficients that depend on exactly one, two, or three positions. Their sum is 3(1 − 1/q).

For any of the radios, the mean reward is

    3/q + (2/3) V₁ + P(a given pair survives) V₂ + P(all survive) V₃.

Every weight is at most 2/3, giving the ceiling 2 + 1/q. Blackout reaches it for every dictionary. Both other radios reach it exactly when only single-position terms remain. To see what that means, take an indicator for one trait value. If it were an additive sum of two nonconstant single-position effects, increasing both independently would give at least three distinct values. A binary indicator cannot do that. Each indicator therefore depends on just one position. The distinct values of one trait cannot depend on different positions because their indicators would sometimes both equal one. Independence of the three traits then forces separate positions, each with a permutation of its q symbols.

This explains the common optimum. The path towards it can differ. Gaps rewards a two-position interaction more than a three-position interaction. Fragments assigns both the same weight.

## Search and measurement

[The simulator](research/evolve.cpp) stores a permutation from call index to animal index. For calls i and j with k matching pulses, their off-diagonal weights in the expected reward are proportional to 2q when k = 2 and zero otherwise for gaps, and k for fragments. This follows by counting compatible erasure masks and dividing by q or q² matching entries respectively. The common factor is 1/(6Nq²) for an ordered pair. Intact contributions and all diagonal terms are constant. The implementation sums over unordered pairs, which introduces another constant factor. Its incremental calculation considers only pairs incident to either swapped call. [A direct sum test](tests/delta.cpp) checks every possible swap index pair in a changing dictionary for each size and each objective.

A run tries 24 × N(N−1)/2 proposals drawn with replacement, 8,424 or 48,384. Starts and proposed swaps are paired across treatments within each size. MT19937 uses the run seed for the initial permutation, seed + 100000 for swaps, seed + 200000 for acceptance draws and seed + 400000 for the balanced shuffle. The reported dictionary is the endpoint, including the last accepted ties.

- Greedy accepts every nonnegative change. Blackout therefore performs a random walk on permutations.
- Cooling accepts negative changes with probability exp(change / temperature). Initial temperature is the specified heat times the RMS initial swap change for the active objective. It declines linearly to zero after 80% of proposals. Each objective’s scale uses the same original dictionary. This normalizes the arbitrary multiplier in the blend reward.
- The even blend evaluates both rewards for each swap and takes their mean. A schedule evaluates only its active reward. Equal total weight on each radio and equal proposal counts do not imply equal compute. The implementation precomputes the weight matrices.
- The two-stage schedules switch after half the proposals. The 24-block schedule and strict alternation start with fragments. The shuffled schedule uses a uniform permutation of exactly half gaps and half fragments. Switching changes the acceptance rule, even with the same total radio weights.

The edge score measures how often two calls differing in exactly one position describe animals differing in exactly one trait. It averages over every such pair. A score of one is equivalent to the gaps ceiling because every distinct compatible pair then shares exactly two traits, the best possible under a bijection. The proof above connects this score to a regular grammar. The replay shows a separate descriptive statistic. Each cell groups all 27 calls by one pulse and reports how often the most common value for a trait is correct in those groups. This uses the full dictionary.

## Transfer to another listener

[The evaluator](research/evaluate.py) draws 16 permutations of the animal IDs with NumPy’s default generator seeded by 300000 + run seed. Orders are shared across treatments. Each prefix of q, 2q, 3q or 4q animals supplies demonstrations, with 3q the primary count. Every remaining animal is tested on its intact call, with no feedback. Unseen refers to the new listener. The original pair used all animals.

- The **grammar learner** assigns the three call positions to distinct traits and a symbol permutation to each. It fits the grammar with the most individual trait matches on demonstrations. There are 3! × (q!)³ possibilities, 1,296 or 82,944. Factorization over positions gives an exact solution. Ties receive uniform weight over complete optimal grammars. The final score counts only completely correct animals. This learner has a strong structural assumption.
- The **neighbor vote** uses every demonstrated call tied for the most shared positions with the test call. Each trait gets its own majority vote. Equal maxima split probability uniformly and independently across traits. This can produce an unseen combination without fitting a grammar.
- Uniform guessing among all animals gives 1/N. A listener that knows demonstrations will never repeat can instead guess among the N − 3q remaining animals, giving 5.56% or 1.92% at the primary example count. Neither fitted learner explicitly excludes demonstrated animals.

Average the held-out exact scores over orders, then over starts. The unit of uncertainty is a paired start. Percentile intervals resample 256 paired differences with replacement 5,000 times and take the 2.5th and 97.5th percentiles. Numeric tables use proportions. The report uses percentages or percentage points. These intervals describe variability across simulated starts and their demonstration sets. They are unadjusted for multiple comparisons and cannot measure uncertainty about human play.

## Files and seeds

| Stage | Seeds | Evidence |
|---|---|---|
| Exploratory prototype | NumPy stream 23 | [Pilot script](research/pilot.py) and [notebook](JOURNAL.md) |
| Temperature choice | 1–32 | [Tuning](results/tuning.txt) |
| Main run | 1001–1256 | [15,360 endpoints](results/dialects.csv), [temperature sweep](results/sensitivity.txt), [per-start transfer](results/scores.csv), [means](results/means.csv), [paired intervals](results/paired.csv) |
| Tie intervention | 2001–2256 | [Per-start changes](results/probe.csv), [summary](results/intervention.csv) |
| Schedule follow-up | 3001–3256 | [Per-start transfer and endpoints](results/schedules.csv), [summary](results/schedule_means.csv) |
| Training replay | 3001–3008 | [Initial state and 24 snapshots](results/replay.csv) |

The two headerless simulator files, dialects.csv and replay.csv, contain q, seed, heat, channel, proposal count, then N animal IDs in call order starting at zero. Other CSV files have headers. The schedule file stores the permutation as space-separated integers in one column. The tie intervention records the counts of strict improvements, accepted neutral swaps and all proposed ties. The quarter rule accepts each tie with probability 1/4. The tiebreak rule accepts a tie only if the other radio would not lose. This last rule has no blend arm.

The temperature sweep includes heat 0, 0.3, 0.6, 1 and 2. Full listener evaluation uses 0 and 0.6, chosen after the pilot. The follow-ups are greedy. The project does not test all combinations of heat, tie rule and schedule. The separate cohorts explain why the same named condition has slightly different percentages in the in-game main chart and the follow-up report.

## Human play and verification

The guided dive selects regular dictionaries from the original greedy fragments-first arm at q = 3. Four fixed demonstrations identify the grammar. [The solver](tests/puzzles.cjs) enumerates all 1,296 possibilities for each of 84 runs and checks the choices, partial calls and replies. The blind test instead samples a run uniformly from the original blackout, blend and fragments-first arms. Three independent symbol relabelings reduce familiarity. The browser randomly orders all animals, gives nine demonstrations and tests the other eighteen without feedback. Saved JSON contains the condition, seed, actual relabeled dictionary, order, answers, version and interface state. Answer i corresponds to order[i + 9], counting from zero.

The [browser test](tests/browser.cjs) uses known answers and a temporary browser profile. The [numerical tests](tests/research.py) compare independent conditional sampling calculations, complete grammar enumeration, vote probabilities, summary statistics and replay endpoints. Reproduction used GCC 13.3, Python 3.12.4, NumPy 1.26.4, Node.js 24.10 and Playwright Chromium on Linux. The Python numerical pipeline and C++ search ran on CPU.
