docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -f apps/api/Dockerfile \
  -t seng0714/oracle-xhs-be:latest \
  --push .