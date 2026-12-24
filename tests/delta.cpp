// Validate the training loop's fast incremental reward against a direct sum.
#define main simulation_main
#include "../research/evolve.cpp"
#undef main
#include <cassert>
template<int Q> void check() {
    World<Q> w;
    typename World<Q>::Map a;
    std::iota(a.begin(),a.end(),0);
    Random rng(17);
    std::shuffle(a.begin(),a.end(),rng);
    for(auto weights:{w.gaps,w.fragments,w.mixture}){
        auto reward=[&](){
            int total=0;
            for(int i=0;i<w.N;++i)
                for(int j=0;j<i;++j)
                    total+=weights[i][j]*w.matches[a[i]][a[j]];
            return total;
        };
        for(int i=0;i<w.N;++i)
            for(int j=0;j<i;++j){
                int expected=reward()+w.delta(weights,a,i,j);
                std::swap(a[i],a[j]);
                assert(reward()==expected);
            }
    }
}
int main(){
    check<3>();check<4>();
    std::cout<<"All 7101 incremental rewards matched direct sums.\n";
}
