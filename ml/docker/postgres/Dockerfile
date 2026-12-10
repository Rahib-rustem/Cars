# Postgres 16 (same alpine base as production) + pgvector, for the ML embeddings store (ML-DATA-08).
#
# Why not the pgvector/pgvector image: it is Debian-based. Switching an existing alpine data
# directory to a glibc image can change text collation and silently corrupt text indexes. Building
# pgvector on the same base keeps the data directory compatible.
#
# Used by the ML integration tests now; production/dev compose switch to this image only with
# approval (TODO ML-FND-11).
FROM postgres:16-alpine

ARG PGVECTOR_VERSION=v0.8.7

# OPTFLAGS="" → no -march=native, so the image runs on any x86-64/arm64 host.
# with_llvm=no → no JIT bitcode, so no clang/llvm toolchain is needed.
RUN apk add --no-cache --virtual .build-deps git build-base \
    && git clone --branch "${PGVECTOR_VERSION}" --depth 1 https://github.com/pgvector/pgvector.git /tmp/pgvector \
    && cd /tmp/pgvector \
    && make OPTFLAGS="" with_llvm=no \
    && make install with_llvm=no \
    && cd / && rm -rf /tmp/pgvector \
    && apk del .build-deps
