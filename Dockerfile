FROM docker.io/cloudflare/sandbox:0.5.1

RUN npm install -g @google/gemini-cli@latest

EXPOSE 8080