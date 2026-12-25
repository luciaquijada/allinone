const onVercel = process.env.VERCEL === "1";
export default {
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "tinyld",
  ],
  ...(onVercel && {
    outputFileTracingIncludes: {
      "/api/translate": [
        "./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/libonnxruntime.so.1",
        "./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/libonnxruntime_providers_shared.so",
      ],
    },
    outputFileTracingExcludes: {
      "/*": [
        "./.models/**",
        "./node_modules/onnxruntime-node/bin/napi-v3/{darwin,win32}/**",
        "./node_modules/onnxruntime-node/bin/napi-v3/linux/arm64/**",
        "./node_modules/onnxruntime-web/dist/*.wasm",
      ],
    },
  }),
};
