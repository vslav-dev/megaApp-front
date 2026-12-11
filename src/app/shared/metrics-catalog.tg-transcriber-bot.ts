import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const TG_TRANSCRIBER_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'tg-transcriber-bot',
  groups: [
    {
      id: 'traffic',
      label: { en: 'Traffic', ru: 'Traffic' },
      metrics: [
        metric('audio_received', {
          label: { en: 'Audio Received', ru: 'Audio Received' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько голосовых/аудио/аудио-документов дошло до обработчика за эту минуту — точка отсчёта воронки, ещё до проверки размера файла.',
            ru: 'Сколько голосовых/аудио/аудио-документов дошло до обработчика за эту минуту — точка отсчёта воронки, ещё до проверки размера файла.',
          },
        }),
        metric('access_denied', {
          label: { en: 'Access Denied', ru: 'Access Denied' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько сообщений пришло от отправителя не из whitelist и не от админа. Такие сообщения игнорируются без ответа — метрика единственный способ увидеть попытки постороннего доступа.',
            ru: 'Сколько сообщений пришло от отправителя не из whitelist и не от админа. Такие сообщения игнорируются без ответа — метрика единственный способ увидеть попытки постороннего доступа.',
          },
        }),
        metric('file_too_large', {
          label: { en: 'File Too Large', ru: 'File Too Large' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько файлов отсеяно проверкой лимита размера ещё до скачивания (лимит — MAX_FILE_SIZE_BYTES, не больше 20 МБ — предел самого Telegram Bot API).',
            ru: 'Сколько файлов отсеяно проверкой лимита размера ещё до скачивания (лимит — MAX_FILE_SIZE_BYTES, не больше 20 МБ — предел самого Telegram Bot API).',
          },
        }),
      ],
    },
    {
      id: 'transcription',
      label: { en: 'Transcription', ru: 'Transcription' },
      metrics: [
        metric('transcriptions_started', {
          label: { en: 'Transcriptions Started', ru: 'Transcriptions Started' },
          color: MetricColor.Violet600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз за эту минуту запущен вызов распознавания через OpenRouter (файл уже успешно скачан).',
            ru: 'Сколько раз за эту минуту запущен вызов распознавания через OpenRouter (файл уже успешно скачан).',
          },
        }),
        metric('transcriptions_completed', {
          label: { en: 'Transcriptions Completed', ru: 'Transcriptions Completed' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько распознаваний за эту минуту завершились успешно.',
            ru: 'Сколько распознаваний за эту минуту завершились успешно.',
          },
        }),
        metric('transcriptions_failed', {
          label: { en: 'Transcriptions Failed', ru: 'Transcriptions Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько вызовов OpenRouter закончились ошибкой (недоступность API, неподдерживаемый формат, пустой ответ и т.п.) — файл при этом был успешно скачан, проблема на стороне распознавания.',
            ru: 'Сколько вызовов OpenRouter закончились ошибкой (недоступность API, неподдерживаемый формат, пустой ответ и т.п.) — файл при этом был успешно скачан, проблема на стороне распознавания.',
          },
        }),
        metric('download_failed', {
          label: { en: 'Download Failed', ru: 'Download Failed' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз не удалось скачать файл с серверов Telegram. Отдельно от transcriptions_failed — это сбой на более раннем шаге, до обращения к OpenRouter.',
            ru: 'Сколько раз не удалось скачать файл с серверов Telegram. Отдельно от transcriptions_failed — это сбой на более раннем шаге, до обращения к OpenRouter.',
          },
        }),
        metric('transcription_duration_ms', {
          label: { en: 'Transcription Duration (ms)', ru: 'Transcription Duration (ms)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'Сколько миллисекунд занял последний завершившийся в эту минуту вызов распознавания. При нескольких распознаваниях в одну минуту (до 2 параллельно) в снепшот попадает только последнее значение.',
            ru: 'Сколько миллисекунд занял последний завершившийся в эту минуту вызов распознавания. При нескольких распознаваниях в одну минуту (до 2 параллельно) в снепшот попадает только последнее значение.',
          },
        }),
        metric('audio_size_bytes', {
          label: { en: 'Audio Size', ru: 'Audio Size' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Размер скачанного аудиофайла последнего распознавания в этой минуте, в байтах.',
            ru: 'Размер скачанного аудиофайла последнего распознавания в этой минуте, в байтах.',
          },
        }),
      ],
    },
    {
      id: 'usage',
      label: { en: 'OpenRouter Usage', ru: 'OpenRouter Usage' },
      metrics: [
        metric('openrouter_input_tokens', {
          label: { en: 'Input Tokens', ru: 'Input Tokens' },
          color: MetricColor.Teal700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько входных токенов (аудио + промпт) израсходовано за эту минуту по всем завершённым распознаваниям.',
            ru: 'Сколько входных токенов (аудио + промпт) израсходовано за эту минуту по всем завершённым распознаваниям.',
          },
        }),
        metric('openrouter_output_tokens', {
          label: { en: 'Output Tokens', ru: 'Output Tokens' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько выходных токенов (текст транскрипта) сгенерировано за эту минуту.',
            ru: 'Сколько выходных токенов (текст транскрипта) сгенерировано за эту минуту.',
          },
        }),
        metric('openrouter_cost_usd', {
          label: { en: 'Cost', ru: 'Cost' },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'sum',
          description: {
            en: 'Сколько реально потрачено на OpenRouter за эту минуту, в долларах — прямой сигнал стоимости нагрузки на бота.',
            ru: 'Сколько реально потрачено на OpenRouter за эту минуту, в долларах — прямой сигнал стоимости нагрузки на бота.',
          },
        }),
      ],
    },
    {
      id: 'delivery',
      label: { en: 'Delivery', ru: 'Delivery' },
      metrics: [
        metric('delivery_failed', {
          label: { en: 'Delivery Failed', ru: 'Delivery Failed' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'Сколько раз готовый транскрипт не удалось отправить пользователю — ни текстом, ни файлом. Распознавание при этом уже успешно завершилось, результат теряется на последнем шаге.',
            ru: 'Сколько раз готовый транскрипт не удалось отправить пользователю — ни текстом, ни файлом. Распознавание при этом уже успешно завершилось, результат теряется на последнем шаге.',
          },
        }),
      ],
    },
    {
      id: 'process-health',
      label: { en: 'Process Health', ru: 'Process Health' },
      metrics: [
        metric('heap_alloc_bytes', {
          label: { en: 'Heap Allocated', ru: 'Heap Allocated' },
          color: MetricColor.Cyan600,
          unit: 'bytes',
          aggregation: 'max',
          description: {
            en: 'Сколько байт памяти занято в heap процесса (Go runtime.MemStats.Alloc), снимается раз в минуту. Канарейка на утечки памяти: устойчивый рост без плато — плохой знак, колебания вверх-вниз от сборщика мусора — норма.',
            ru: 'Сколько байт памяти занято в heap процесса (Go runtime.MemStats.Alloc), снимается раз в минуту. Канарейка на утечки памяти: устойчивый рост без плато — плохой знак, колебания вверх-вниз от сборщика мусора — норма.',
          },
        }),
        metric('goroutines', {
          label: { en: 'Goroutines', ru: 'Goroutines' },
          color: MetricColor.Cyan600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'Сколько горутин активно в процессе, снимается раз в минуту. Канарейка на утечки горутин — устойчивый рост без стабилизации сигнализирует о проблеме.',
            ru: 'Сколько горутин активно в процессе, снимается раз в минуту. Канарейка на утечки горутин — устойчивый рост без стабилизации сигнализирует о проблеме.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Bot Process', ru: 'Bot Process' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Bot CPU Avg', ru: 'Bot CPU Avg' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          description: {
            en: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Bot CPU Peak', ru: 'Bot CPU Peak' },
          color: MetricColor.Pink500,
          aggregation: 'max',
          description: {
            en: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Bot RSS', ru: 'Bot RSS' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
            ru: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Pulse' },
      metrics: [
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'Техническая отметка живости процесса — экспортёр метрик автоматически проставляет 1 в каждый минутный снепшот. Подтверждает, что процесс жив и успешно сформировал снепшот.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик автоматически проставляет 1 в каждый минутный снепшот. Подтверждает, что процесс жив и успешно сформировал снепшот.',
          },
        }),
      ],
    },
  ],
};
