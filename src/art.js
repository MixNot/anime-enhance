// Port of ArtCNN C4F16, commit 0837e5326e710f49e2ab0a8d995da0708047442e.
// Keep the original weight file intact. Each work item computes four
// channel groups for a pixel, sharing the same neighbourhood reads.
import model from "./weights.js";
function shader(block, n, half) {
  const type = half ? "vec4h" : "vec4f",
    mat = half ? "mat4x4<f16>" : "mat4x4<f32>";
  const last = n === 6;
  const parts = [
    half ? "enable f16;" : "",
    `
 @group(0) @binding(0) var src:texture_2d<f32>;
 @group(0) @binding(1) var dst:texture_storage_2d<rgba16float,write>;
 ${n === 5 ? "@group(0) @binding(2) var residual:texture_2d<f32>;" : ""}
 @compute @workgroup_size(8,8)
 fn main(@builtin(global_invocation_id) id:vec3u){
 let p=vec2i(id.xy);
 let size=vec2i(textureDimensions(src))/${n ? 2 : 1};
 if(any(p>=size)){return;}
 `,
  ];
  const terms = new Map();
  for (const [, idx, bias] of block.matchAll(/V4 result(\d) = V4\(([^)]+)\)/g))
    parts.push(`var r${idx}=${type}(${bias});`);
  for (const [, idx, weight, k, x, y] of block.matchAll(
    /result(\d) \+= [VM]4\(([^)]+)\) \* inp_(\d)_(\d)_(\d);/g,
  )) {
    const key = k + x + y;
    if (!terms.has(key)) terms.set(key, []);
    terms.get(key).push(`r${idx}+=${n ? mat : type}(${weight})*a;`);
  }
  if (terms.size !== (n ? 36 : 9)) throw Error("ArtCNN weights");
  for (const [key, ops] of terms) {
    const [k, x, y] = key.split("").map(Number);
    const pos = `clamp(p+vec2i(${x - 1},${y - 1}),vec2i(0),size-vec2i(1))`;
    const sample = n
      ? `${type}(textureLoad(src,${pos}*2+vec2i(${k % 2},${k >> 1}),0))`
      : `${half ? "f16" : "f32"}(dot(textureLoad(src,${pos},0).rgb,vec3f(.2126,.7152,.0722)))`;
    parts.push(`{let a=${sample};${ops.join("")}}`);
  }
  for (let i = 0; i < (last ? 1 : 4); i++) {
    const at = last ? "p" : `p*2+vec2i(${i % 2},${i >> 1})`;
    let value = `vec4f(r${i})`;
    if (n > 0 && n < 5) value = `max(${value},vec4f(0))`;
    if (n === 5) value += `+textureLoad(residual,${at},0)`;
    parts.push(`textureStore(dst,${at},${value});`);
  }
  return parts.join("\n") + "}";
}
export async function makeArt(device, input, half) {
  const { width: w, height: h } = input;
  const texture = (s) =>
    device.createTexture({
      size: [w * s, h * s],
      format: "rgba16float",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
    });
  const skip = texture(2),
    a = texture(2),
    b = texture(2),
    output = texture(1);
  const buffers = [input, skip, a, b, a, b, a, output];
  const steps = await Promise.all(
    model
      .split("//!DESC")
      .slice(1, 8)
      .map(async (block, n) => {
        const module = device.createShaderModule({
          code: shader(block, n, half),
          label: "ArtCNN " + n,
        });
        const pipeline = await device.createComputePipelineAsync({
          layout: "auto",
          compute: { module, entryPoint: "main" },
        });
        const textures = buffers.slice(n, n + 2);
        if (n === 5) textures.push(skip);
        const group = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: textures.map((t, binding) => ({
            binding,
            resource: t.createView(),
          })),
        });
        return { pipeline, group };
      }),
  );
  return {
    getOutputTexture: () => output,
    record(encoder) {
      const pass = encoder.beginComputePass();
      for (const { pipeline, group } of steps) {
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, group);
        pass.dispatchWorkgroups(Math.ceil(w / 8), Math.ceil(h / 8));
      }
      pass.end();
    },
  };
}
const subpixels = `
 let xy = min(vec2u(sampleUV * vec2f(textureDimensions(original)) * 2.0), textureDimensions(original)*2u-vec2u(1));
 let y = textureLoad(enhanced,vec2i(xy/2u),0)[(xy.y%2u)*2u+(xy.x%2u)];`;
export const cuSample = subpixels + "let processed = source + vec3f(y);";
export const artSample =
  subpixels +
  `let processed = source + vec3f(clamp(y,0.,1.)-dot(source,vec3f(.2126,.7152,.0722)));`;
