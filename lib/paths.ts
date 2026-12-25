import type { Lang, TeachingPath } from "./types";

export const CADENCE_CPP = `#include <iostream>
#include <vector>

int main() {
  std::vector<double> t;
  double x;
  while (std::cin >> x) t.push_back(x);
  if (t.size() < 2) {
    std::cout << "insufficient data\\n";
    return 0;
  }
  double sum = 0;
  for (size_t i = 1; i < t.size(); ++i) sum += t[i] - t[i - 1];
  double avg = sum / (t.size() - 1);
  std::cout << (60.0 / avg) << " steps/min\\n";
  return 0;
}
`;

export const FOUNDER_PENDING: Record<string, { zh: string[]; en: string[] }> = {
  "v4-path-step-cadence": {
    zh: [
      "创始人本人是否做过步频/步态相关练习，以及真实用时，尚未写入。",
      "创始人第一次算错间隔数的具体经过，尚未提供一手记录。",
      "真实过来人路径需等创始人补齐一手事实后再发布。",
    ],
    en: [
      "Whether the founder personally practiced step-cadence or gait work, and actual hours, is not yet recorded.",
      "The founder's own first off-by-one mistake is not yet a first-hand note.",
      "A founder biography path will be published only after first-hand facts are filled in.",
    ],
  },
  "v4-path-nonstem-museum-label": {
    zh: [
      "创始人是否写过博物馆展签或做过对外讲解，尚未写入。",
      "创始人真实试读对象与修改记录，尚未提供一手事实。",
      "本路径依据湖南省博物馆与英国 V&A 公开展签指南整理，不是作者自传。",
    ],
    en: [
      "Whether the founder has written museum labels or explained ideas in public is not yet recorded.",
      "The founder's own reader-test notes are not yet first-hand facts.",
      "This path is assembled from open Hunan Museum and UK V&A label guides, not founder biography.",
    ],
  },
};

export function skippableStepIds(path: TeachingPath): string[] {
  const ids: string[] = [];
  path.nights.forEach((night) => {
    night.steps.zh.forEach((_, index) => {
      if (index === night.steps.zh.length - 1 && night.night === 2) {
        ids.push(`${path.path_id}-n${night.night}-s${index}`);
      }
    });
  });
  return ids;
}

export function weekPlan(path: TeachingPath, lang: Lang) {
  if (path.path_id === "v4-path-step-cadence") {
    return lang === "zh"
      ? {
          schedule: "本周二晚：第 1 晚只做手机备忘录计算；第 2 晚用表格或 C++ 复核。",
          artifact: "1 份含边界情况的测试样例表 + 1 条简短复现说明。",
          next: "下一晚从核对 [0.0, 0.5, 1.0, 1.5] 是否得到 120 步/分钟开始。",
        }
      : {
          schedule: "This week's two nights: Night 1 phone-notes math; Night 2 spreadsheet or C++ check.",
          artifact: "1 verified test-case table (including edge cases) + 1 short reproducibility note.",
          next: "Start the next night by confirming [0.0, 0.5, 1.0, 1.5] outputs 120 steps/min.",
        };
  }
  return lang === "zh"
    ? {
        schedule: "本周二晚：第 1 晚改出 60 字展签；第 2 晚找 1 位外专业同学盲测并改第二版。",
        artifact: "1 份“原文 vs 60 字展签”对照稿 + 1 条试读修改记录。",
        next: "下一晚从把展签拿给一位不同专业的同学、先不解释开始。",
      }
    : {
        schedule: "This week's two nights: Night 1 rewrite a ≤60-word label; Night 2 run a 60-second blind read.",
        artifact: "1 before/after label draft + 1 short revision log after a friend reads it.",
        next: "Start the next night by handing the label to a friend from another major, with no explanation first.",
      };
}
