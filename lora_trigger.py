import os
import csv
import folder_paths

TRIGGER_MAP = {}
txt_path = os.path.join(os.path.dirname(__file__), "lora_triggers.txt")

if os.path.exists(txt_path):
    try:
        with open(txt_path, 'r', encoding='utf-8') as f:
            # 使用 csv 模块，以 '=' 作为分隔符，双引号作为包裹符
            reader = csv.reader(f, delimiter='=', quotechar='"')
            for row in reader:
                if len(row) >= 2:
                    # 清理文件名，并统一转为小写
                    lora_name = row[0].strip().lower()
                    # row[1] 会完美保留引号内的所有换行符 \n
                    triggers = row[1].strip()
                    TRIGGER_MAP[lora_name] = triggers
                    
        print(f"[LoraTrigger] 成功从 TXT 加载 {len(TRIGGER_MAP)} 条触发词映射。")
    except Exception as e:
        print(f"[LoraTrigger] 读取 TXT 失败: {e}")
else:
    print(f"[LoraTrigger] 未找到 lora_triggers.txt，请确保文件存在。")


class LoraLoaderWithTriggerDisplay:
    @classmethod
    def INPUT_TYPES(cls):
        lora_list = folder_paths.get_filename_list("loras")
        return {
            "required": {
                "model": ("MODEL",),
                "clip": ("CLIP",),
                "lora_name": (lora_list, ),
                "strength_model": ("FLOAT", {"default": 1.0, "min": -10.0, "max": 10.0, "step": 0.01}),
                "strength_clip": ("FLOAT", {"default": 1.0, "min": -10.0, "max": 10.0, "step": 0.01}),
            },
            "optional": {
                "trigger_words": ("STRING", {
                    "multiline": True, 
                    "default": TRIGGER_MAP.get(lora_list[0].lower() if lora_list else "", "未找到触发词")
                }),
            }
        }

    RETURN_TYPES = ("MODEL", "CLIP")
    FUNCTION = "load_lora"
    CATEGORY = "loaders"

    def load_lora(self, model, clip, lora_name, strength_model, strength_clip, trigger_words=""):
        import comfy.utils
        lora_path = folder_paths.get_full_path("loras", lora_name)
        lora = comfy.utils.load_torch_file(lora_path, safe_load=True)
        model_lora, clip_lora = comfy.sd.load_lora_for_models(model, clip, lora, strength_model, strength_clip)
        return (model_lora, clip_lora)

NODE_CLASS_MAPPINGS = {
    "LoraLoaderWithTriggerDisplay": LoraLoaderWithTriggerDisplay
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "LoraLoaderWithTriggerDisplay": "LoRA Loader With Trigger"
}