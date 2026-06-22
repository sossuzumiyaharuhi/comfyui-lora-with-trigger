import { app } from "../../../scripts/app.js";

app.registerExtension({
    name: "Comfy.LoraTriggerStaticCopy",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "LoraLoaderWithTriggerDisplay") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;

            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;

                const triggerWidget = this.widgets.find((w) => w.name === "trigger_words");
                const loraWidget = this.widgets.find((w) => w.name === "lora_name");

                if (triggerWidget) {
                    triggerWidget.inputEl.readOnly = true;
                    triggerWidget.inputEl.style.opacity = 0.8;
                }

                // 添加复制按钮
                const copyBtn = document.createElement("button");
                copyBtn.textContent = "Copy Trigger";
                copyBtn.style.marginTop = "2px";
                copyBtn.style.cursor = "pointer";
                copyBtn.onclick = () => {
                    if (triggerWidget) {
                        navigator.clipboard.writeText(triggerWidget.value).then(() => {
                            const originalText = copyBtn.textContent;
                            copyBtn.textContent = "Copied!";
                            setTimeout(() => copyBtn.textContent = originalText, 1000);
                        });
                    }
                };
                triggerWidget.element.appendChild(copyBtn);

                // 核心联动：监听下拉框变化
                if (loraWidget && triggerWidget) {
                    const originalCallback = loraWidget.callback;
                    loraWidget.callback = async (value) => {
                        if (originalCallback) originalCallback(value);
                        
                        // 获取映射表
                        if (!window.LORA_TRIGGER_MAP) {
                            try {
                                const resp = await fetch("/lora_trigger_map");
                                window.LORA_TRIGGER_MAP = await resp.json();
                            } catch(e) {
                                console.error("获取触发词映射失败", e);
                            }
                        }

                        const lowerValue = value.toLowerCase();
                        if (window.LORA_TRIGGER_MAP && window.LORA_TRIGGER_MAP[lowerValue]) {
                            // 【核心修复】将转义的 \\n 还原为真实的换行符 \n
                            let rawTriggers = window.LORA_TRIGGER_MAP[lowerValue];
                            triggerWidget.value = rawTriggers.replace(/\\n/g, '\n');
                            
                            // 强制刷新前端文本框的显示
                            triggerWidget.inputEl.value = triggerWidget.value;
                        } else {
                            triggerWidget.value = "未找到触发词";
                        }
                    };
                    
                    // 页面加载时自动执行一次
                    loraWidget.callback(loraWidget.value);
                }

                return r;
            };
        }
    }
});