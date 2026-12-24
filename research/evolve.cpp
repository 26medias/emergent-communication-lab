// A sender is a permutation from three-pulse calls to animals (stored in reverse
// for fast lookup). A tabular listener samples a recorded animal consistent with
// the surviving pulses. See METHODS.md for the exact expected reward.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <vector>

using Random = std::mt19937;

unsigned draw(Random &gen, unsigned n) {
    unsigned x;
    do x = gen(); while (x < (0u - n) % n);
    return x % n;
}

template<int Q> struct World {
    static constexpr int N = Q*Q*Q;
    using Map = std::array<int, N>;
    using Matrix = std::array<Map, N>;
    Matrix matches{}, gaps{}, fragments{}, mixture{};

    World() {
        for (int i=0; i<N; ++i) for (int j=0; j<N; ++j) {
            int a=i, b=j, k=0;
            for (int d=0; d<3; ++d) { k += a % Q == b % Q; a/=Q; b/=Q; }
            matches[i][j]=k;
            // Off-diagonal weights in common units 1/(6 N Q^2).
            gaps[i][j] = k==2 ? 2*Q : 0;
            fragments[i][j] = k==3 ? 0 : k;
            mixture[i][j] = gaps[i][j] + fragments[i][j];
        }
    }

    // Change of the sum over unordered pairs. The swapped pair itself is fixed.
    int delta(const Matrix &w, const Map &a, int i, int j) const {
        auto &left = matches[a[i]], &right = matches[a[j]];
        int change=0;
        for (int k=0; k<N; ++k)
            change += (w[i][k]-w[j][k]) * (right[a[k]]-left[a[k]]);
        return change - 2*w[i][j]*(3-left[a[j]]);
    }

    void run(int seed, int passes, double heat, bool trace, bool probe, bool schedule) const {
        Random start(seed), moves(seed+100000), coins(seed+200000);
        Map initial;
        std::iota(initial.begin(), initial.end(), 0);
        for (int i=N-1; i>0; --i) std::swap(initial[i], initial[draw(start,i+1)]);
        const int count=passes*N*(N-1)/2;
        struct Move { int i, j; double noise; };
        std::vector<Move> steps(count);
        for (Move &m: steps) {
            m.i=draw(moves,N);
            m.j=draw(moves,N-1);
            if (m.j>=m.i) ++m.j;
            m.noise=-std::log((coins()+0.5)/4294967296.);
        }
        // Normalize heat by the RMS fitness difference over all initial swaps.
        auto scale = [&](const Matrix& w) {
            double sq=0;
            for (int i=0;i<N;++i) for (int j=0;j<i;++j) {
                double d=delta(w,initial,i,j);
                sq+=d*d;
            }
            return std::sqrt(2*sq/(N*(N-1)));
        };
        double scales[]={0,scale(gaps),scale(fragments),scale(mixture)};
        const Matrix *weights[]={nullptr,&gaps,&fragments,&mixture};
        const char *names[]={"blackout","gaps","fragments","mix","gaps-first","fragments-first",
                             "shuffle","alternating","blocks"};
        std::vector<int> sequence;
        if (schedule) {
            Random order(seed+400000);
            sequence.resize(count);
            for(int i=0;i<count;++i) sequence[i]=1+(i>=count/2);
            for(int i=count-1;i>0;--i) std::swap(sequence[i],sequence[draw(order,i+1)]);
        }
        const char *rules[]={"allow","reject","tiebreak","quarter"};
        for (int rule=0;rule<(probe?4:1);rule++)
        for (int variant=schedule?3:0;variant<(schedule?9:6);variant++) {
            if (probe && (!variant || (rule==2 && variant==3))) continue;
            int uphill=0, sideways=0, ties=0;
            auto a=initial;
            auto record=[&](int step){
                std::cout<<Q<<','<<seed<<','<<heat<<','<<names[variant]<<','<<step;
                if (probe) std::cout<<','<<rules[rule]<<','<<uphill<<','<<sideways<<','<<ties;
                for (int v:a) std::cout<<','<<v;
                std::cout<<'\n';
            };
            if(trace) record(0);
            for (int t=0;t<count;++t) {
                int channel=variant;
                if (variant==4) channel=t<count/2?1:2;
                if (variant==5) channel=t<count/2?2:1;
                if (variant==6) channel=sequence[t];
                if (variant==7) channel=2-(t%2);
                if (variant==8) channel=2-((t/(count/24))%2);
                auto [i,j,noise]=steps[t];
                double remaining = std::max(0.,1.-1.25*t/count);
                double temp=heat*scales[channel]*remaining;
                int gain = channel ? delta(*weights[channel],a,i,j) : 0;
                bool accept = gain + temp*noise >= 0;
                if (gain==0) {
                    ++ties;
                    if (rule==1) accept=false;
                    if (rule==2) accept=delta(*weights[3-channel],a,i,j)>=0;
                    if (rule==3) accept=noise>=std::log(4.);
                    sideways+=accept;
                }
                uphill+=gain>0;
                if (accept) std::swap(a[i],a[j]);
                if (t+1==count || (trace && (t+1)%(count/24)==0)) record(t+1);
            }
        }
    }
};

int main(int argc,char** argv) {
    if (argc<6) {
        std::cerr<<"Usage: evolve Q seed_start seed_count passes heat [trace|probe|schedule|replay]\n";
        return 1;
    }
    int q=std::stoi(argv[1]), start=std::stoi(argv[2]), n=std::stoi(argv[3]);
    int passes=std::stoi(argv[4]);
    if ((q!=3 && q!=4) || passes<1 || n<1) return 2;
    std::string mode=argc>6?argv[6]:"";
    if ((mode=="schedule" || mode=="trace" || mode=="replay") && passes%24) return 4;
    if (mode=="probe" && std::stod(argv[5])!=0) return 3;
    const bool trace=mode=="trace" || mode=="replay";
    const bool schedule=mode=="schedule" || mode=="replay";
    World<3> small;
    World<4> large;
    for (int seed=start;seed<start+n;seed++){
        if(q==3) small.run(seed,passes,std::stod(argv[5]),trace,mode=="probe",schedule);
        else large.run(seed,passes,std::stod(argv[5]),trace,mode=="probe",schedule);
    }
    return 0;
}
