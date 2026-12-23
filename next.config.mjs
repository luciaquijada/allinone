const onVercel = process.env.VERCEL === "1";
export default {
  devIndicators: false,
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "tinyld",
  ],
  ...(onVercel && {
    outputFileTracingIncludes: {
      "/api/{translate,saves}": [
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
