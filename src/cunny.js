// SPDX-License-Identifier: LGPL-3.0-or-later
// Adapted for WebGPU in Anime Enhance 1.1.0, 2026-12-13.
// CuNNy-fast-DS, Copyright (c) 2024 funnyplanter.
// Load the original GLSL coefficients locally and emit four WGSL compute passes.
import model from "./cu-weights.js";
export async function makeCuNNy(device, input, half) {
  const w = input.width,
    h = input.height;
  if (w * 3 > device.limits.maxTextureDimension2D)
    throw Error("RESOLUTION_LIMIT");
  // Feature maps are packed horizontally. The last pass stores four luma
  // corrections per pixel, read in raster order by the compositor.
  const tex = [
    input,
    ...[3, 3, 2, 1].map((s) =>
      device.createTexture({
        size: [w * s, h],
        format: "rgba16float",
        usage:
          GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
      }),
    ),
  ];
  const layers = model.split("//!DESC").slice(1);
  if (layers.length !== 4) throw Error("CuNNy layers");
  const steps = await Promise.all(
    layers.map(async (block, n) => {
      const width = [1, 3, 3, 2][n],
        out = [3, 3, 2, 1][n],
        v = half ? "vec4h" : "vec4f",
        mat = half ? "mat4x4<f16>" : "mat4x4<f32>";
      let code =
        (half ? "enable f16;" : "") +
        `
 @group(0) @binding(0) var src:texture_2d<f32>;
 @group(0) @binding(1) var dst:texture_storage_2d<rgba16float,write>;
 @compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 let p=vec2i(id.xy); let size=vec2i(textureDimensions(src))/vec2i(${width},1); if(any(p>=size)){return;}
 `;
      for (let i = 0; i < out; i++) code += "var r" + i + "=" + v + "(0);\n";
      const ix = {};
      let count = 0,
        terms = 0;
      for (const m of block.matchAll(
        /(s\d_\d_\d) = G\[(\d)\]\[xy.y\+(\d)\]\[xy.x\+(\d)\]|(r\d) \+= ([MV])4\(([^)]+)\)(?: \* (s\d_\d_\d))?;/g,
      )) {
        if (m[1]) {
          const pos = `clamp(p+vec2i(${m[4] - 1},${m[3] - 1}),vec2i(0),size-vec2i(1))`;
          ix[m[1]] = "a" + count++;
          const load = n
            ? `${v}(textureLoad(src,${pos}*vec2i(${width},1)+vec2i(${m[2]},0),0))`
            : `${half ? "f16" : "f32"}(dot(textureLoad(src,${pos},0).rgb,vec3f(.2126,.7152,.0722)))`;
          code += "let " + ix[m[1]] + "=" + load + ";\n";
        } else {
          terms++;
          code +=
            m[5] +
            "+=" +
            (m[6] === "M" ? mat : v) +
            "(" +
            m[7] +
            ")" +
            (m[8] ? "*" + ix[m[8]] : "") +
            ";\n";
        }
      }
      if (
        terms !== out * (9 * width + 1) ||
        count !== 9 * width ||
        code.includes("undefined")
      )
        throw Error("bad layout");
      for (let i = 0; i < out; i++)
        code += `textureStore(dst,p*vec2i(${out},1)+vec2i(${i},0),${n < 3 ? "max(vec4f(r" + i + "),vec4f(0))" : "vec4f(r0)"});`;
      code += "}";
      const pipeline = await device.createComputePipelineAsync({
        layout: "auto",
        compute: {
          module: device.createShaderModule({ code }),
          entryPoint: "main",
        },
      });
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: tex
          .slice(n, n + 2)
          .map((t, binding) => ({ binding, resource: t.createView() })),
      });
      return { pipeline, group };
    }),
  );
  return {
    getOutputTexture: () => tex.at(-1),
    record(e) {
      const pass = e.beginComputePass();
      for (let { pipeline, group } of steps) {
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8));
      }
      pass.end();
    },
  };
}
