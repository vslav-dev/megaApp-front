import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const TG_TRANSCRIBER_BOT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'tg-transcriber-bot',
  groups: [
    {
      id: 'traffic',
      label: { en: 'Traffic', ru: 'Трафик' },
      metrics: [
        metric('audio_received', {
          label: { en: 'Audio Received', ru: 'Получено аудио' },
          color: MetricColor.Blue600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many voice messages, audio files and audio documents reached the handler this minute: the start of the funnel, before the file size check.',
            ru: 'Сколько голосовых/аудио/аудио-документов дошло до обработчика за эту минуту — точка отсчёта воронки, ещё до проверки размера файла.',
          },
        }),
        metric('access_denied', {
          label: { en: 'Access Denied', ru: 'Доступ запрещён' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many messages came from a sender not on the whitelist and not the admin. Such messages are ignored without a reply; the metric is the only way to see outside access attempts.',
            ru: 'Сколько сообщений пришло от отправителя не из whitelist и не от админа. Такие сообщения игнорируются без ответа — метрика единственный способ увидеть попытки постороннего доступа.',
          },
        }),
        metric('file_too_large', {
          label: { en: 'File Too Large', ru: 'Файл слишком большой' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many files were filtered out by the size limit check before downloading (the limit is MAX_FILE_SIZE_BYTES, at most 20 MB, the limit of the Telegram Bot API itself).',
            ru: 'Сколько файлов отсеяно проверкой лимита размера ещё до скачивания (лимит — MAX_FILE_SIZE_BYTES, не больше 20 МБ — предел самого Telegram Bot API).',
          },
        }),
      ],
    },
    {
      id: 'transcription',
      label: { en: 'Transcription', ru: 'Транскрибация' },
      metrics: [
        metric('transcriptions_started', {
          label: { en: 'Transcriptions Started', ru: 'Транскрибаций начато' },
          color: MetricColor.Violet600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute a recognition call through OpenRouter was started (the file was already downloaded).',
            ru: 'Сколько раз за эту минуту запущен вызов распознавания через OpenRouter (файл уже успешно скачан).',
          },
        }),
        metric('transcriptions_completed', {
          label: { en: 'Transcriptions Completed', ru: 'Транскрибаций завершено' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many recognitions completed successfully this minute.',
            ru: 'Сколько распознаваний за эту минуту завершились успешно.',
          },
        }),
        metric('transcriptions_failed', {
          label: { en: 'Transcriptions Failed', ru: 'Транскрибаций не удалось' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many OpenRouter calls ended with an error (API unavailable, unsupported format, empty response and so on); the file was downloaded fine, the problem is on the recognition side.',
            ru: 'Сколько вызовов OpenRouter закончились ошибкой (недоступность API, неподдерживаемый формат, пустой ответ и т.п.) — файл при этом был успешно скачан, проблема на стороне распознавания.',
          },
        }),
        metric('download_failed', {
          label: { en: 'Download Failed', ru: 'Сбой загрузки' },
          color: MetricColor.Amber600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: "How many times a file could not be downloaded from Telegram's servers. Separate from transcriptions_failed: this is a failure at an earlier step, before calling OpenRouter.",
            ru: 'Сколько раз не удалось скачать файл с серверов Telegram. Отдельно от transcriptions_failed — это сбой на более раннем шаге, до обращения к OpenRouter.',
          },
        }),
        metric('transcription_duration_ms', {
          label: { en: 'Transcription Duration (ms)', ru: 'Длительность транскрибации (мс)' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many milliseconds the last recognition call completed this minute took. With several recognitions in one minute (up to 2 in parallel), only the last value gets into the snapshot.',
            ru: 'Сколько миллисекунд занял последний завершившийся в эту минуту вызов распознавания. При нескольких распознаваниях в одну минуту (до 2 параллельно) в снепшот попадает только последнее значение.',
          },
        }),
        metric('audio_size_bytes', {
          label: { en: 'Audio Size', ru: 'Размер аудио' },
          color: MetricColor.Cyan600,
          aggregation: 'avg',
          description: {
            en: 'Size of the downloaded audio file of the last recognition this minute, in bytes.',
            ru: 'Размер скачанного аудиофайла последнего распознавания в этой минуте, в байтах.',
          },
        }),
      ],
    },
    {
      id: 'usage',
      label: { en: 'OpenRouter Usage', ru: 'Расход OpenRouter' },
      metrics: [
        metric('openrouter_input_tokens', {
          label: { en: 'Input Tokens', ru: 'Входные токены' },
          color: MetricColor.Teal700,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many input tokens (audio plus prompt) were used this minute across all completed recognitions.',
            ru: 'Сколько входных токенов (аудио + промпт) израсходовано за эту минуту по всем завершённым распознаваниям.',
          },
        }),
        metric('openrouter_output_tokens', {
          label: { en: 'Output Tokens', ru: 'Выходные токены' },
          color: MetricColor.Teal500,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many output tokens (transcript text) were generated this minute.',
            ru: 'Сколько выходных токенов (текст транскрипта) сгенерировано за эту минуту.',
          },
        }),
        metric('openrouter_cost_usd', {
          label: { en: 'Cost', ru: 'Стоимость' },
          color: MetricColor.Amber600,
          unit: 'money',
          aggregation: 'sum',
          description: {
            en: "How much was actually spent on OpenRouter this minute, in dollars: a direct signal of the cost of the bot's load.",
            ru: 'Сколько реально потрачено на OpenRouter за эту минуту, в долларах — прямой сигнал стоимости нагрузки на бота.',
          },
        }),
      ],
    },
    {
      id: 'delivery',
      label: { en: 'Delivery', ru: 'Доставка' },
      metrics: [
        metric('delivery_failed', {
          label: { en: 'Delivery Failed', ru: 'Сбой доставки' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times a finished transcript could not be sent to the user, neither as text nor as a file. The recognition had already succeeded; the result is lost at the last step.',
            ru: 'Сколько раз готовый транскрипт не удалось отправить пользователю — ни текстом, ни файлом. Распознавание при этом уже успешно завершилось, результат теряется на последнем шаге.',
          },
        }),
      ],
    },
    {
      id: 'process-health',
      label: { en: 'Process Health', ru: 'Здоровье процесса' },
      metrics: [
        metric('heap_alloc_bytes', {
          label: { en: 'Heap Allocated', ru: 'Выделено в куче' },
          color: MetricColor.Cyan600,
          unit: 'bytes',
          aggregation: 'max',
          description: {
            en: 'How many bytes of memory are in use in the process heap (Go runtime.MemStats.Alloc), taken once a minute. A canary for memory leaks: steady growth without a plateau is a bad sign, ups and downs from the garbage collector are fine.',
            ru: 'Сколько байт памяти занято в heap процесса (Go runtime.MemStats.Alloc), снимается раз в минуту. Канарейка на утечки памяти: устойчивый рост без плато — плохой знак, колебания вверх-вниз от сборщика мусора — норма.',
          },
        }),
        metric('goroutines', {
          label: { en: 'Goroutines', ru: 'Горутины' },
          color: MetricColor.Cyan600,
          aggregation: 'max',
          integerValued: true,
          description: {
            en: 'How many goroutines are active in the process, taken once a minute. A canary for goroutine leaks: steady growth without stabilizing signals a problem.',
            ru: 'Сколько горутин активно в процессе, снимается раз в минуту. Канарейка на утечки горутин — устойчивый рост без стабилизации сигнализирует о проблеме.',
          },
        }),
      ],
    },
    {
      id: 'process',
      label: { en: 'Bot Process', ru: 'Процесс бота' },
      metrics: [
        metric('process_cpu_ratio_avg', {
          label: { en: 'Bot CPU Avg', ru: 'CPU бота: средн.' },
          color: MetricColor.Pink600,
          aggregation: 'avg',
          description: {
            en: "Average share of the server's total CPU power that the bot process itself used over the minute.",
            ru: 'Средняя доля общей CPU-мощности сервера, которую за минуту съел сам процесс бота.',
          },
        }),
        metric('process_cpu_ratio_max', {
          label: { en: 'Bot CPU Peak', ru: 'CPU бота: пик' },
          color: MetricColor.Pink500,
          aggregation: 'max',
          description: {
            en: 'Peak share of server CPU taken by the bot process in one of the 5-second samples of this minute.',
            ru: 'Пиковая доля CPU сервера, которую занимал процесс бота в одном из 5-секундных замеров этой минуты.',
          },
        }),
        metric('process_rss_bytes', {
          label: { en: 'Bot RSS', ru: 'RSS бота' },
          color: MetricColor.Orange600,
          aggregation: 'avg',
          description: {
            en: 'Current RSS of the bot process: how much physical memory the service itself holds right now.',
            ru: 'Текущий RSS процесса бота: сколько физической памяти реально держит сам сервис прямо сейчас.',
          },
        }),
      ],
    },
    {
      id: 'pulse',
      label: { en: 'Pulse', ru: 'Пульс' },
      metrics: [
        metric('heartbeat', {
          label: { en: 'Heartbeat', ru: 'Heartbeat' },
          aggregation: 'last',
          integerValued: true,
          description: {
            en: 'A technical liveness mark: the metrics exporter automatically puts 1 into every minute snapshot. Confirms that the process is alive and built the snapshot.',
            ru: 'Техническая отметка живости процесса — экспортёр метрик автоматически проставляет 1 в каждый минутный снепшот. Подтверждает, что процесс жив и успешно сформировал снепшот.',
          },
        }),
      ],
    },
  ],
};
