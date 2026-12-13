import { MetricColor } from '@app/shared/metric-colors';
import { metric, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

export const SOZVON_KONSPEKT_METRICS_DEFINITION: MetricsServiceDefinition = {
  service: 'sozvon-konspekt',
  groups: [
    {
      id: 'recognition',
      label: { en: 'Recognition', ru: 'Распознавание' },
      metrics: [
        metric('recognition_success', {
          label: { en: 'Successful Recognitions', ru: 'Успешные распознавания' },
          color: MetricColor.Green600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many voice recordings this minute were downloaded, recognized through OpenRouter and saved back to Yandex Disk as a text file. Zero is fine if there were simply no new recordings to process this minute.',
            ru: 'Сколько голосовых записей за эту минуту были успешно скачаны, распознаны через OpenRouter и сохранены обратно на Яндекс.Диск в виде текстового файла. Ноль — нормально, если в эту минуту просто не было новых записей для обработки.',
          },
        }),
        metric('recognition_failed', {
          label: { en: 'Failed Recognitions', ru: 'Неудачные распознавания' },
          color: MetricColor.Red600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many recognition attempts this minute ended with an error at any step: downloading from Disk, sending to the model, or uploading the finished text back. A recording that failed stays without a .txt file and will be picked up again on the next polling cycle.',
            ru: 'Сколько попыток распознать запись за эту минуту закончились ошибкой — на любом из шагов: скачивание с Диска, отправка в модель или загрузка готового текста обратно. Запись, упавшая с ошибкой, останется без .txt-файла и будет подхвачена повторно на следующем цикле поллинга.',
          },
        }),
        metric('recognition_cost_usd', {
          label: { en: 'Recognition Cost', ru: 'Стоимость распознавания' },
          color: MetricColor.Blue600,
          unit: 'money',
          aggregation: 'sum',
          description: {
            en: 'How many US dollars all successful recognitions cost this minute in total, at OpenRouter rates (model input plus output tokens). Zero means either there were no successful recognitions or OpenRouter returned no cost data for a request.',
            ru: 'Сколько долларов США суммарно стоили все успешные распознавания за эту минуту, по тарифам OpenRouter (входные + выходные токены модели). Ноль — либо не было успешных распознаваний, либо OpenRouter не вернул данные о стоимости для конкретного запроса.',
          },
        }),
      ],
    },
    {
      id: 'performance',
      label: { en: 'Performance', ru: 'Производительность' },
      metrics: [
        metric('convert_time_ratio', {
          label: { en: 'Conversion Time Ratio', ru: 'Доля времени конвертации' },
          color: MetricColor.Violet600,
          aggregation: 'avg',
          description: {
            en: 'How many seconds of real time compressing the audio before sending it to the model takes per second of the recording itself; for example, 5% means a one-minute call is compressed in 3 seconds. Computed not per recording but from the total time and the total duration of all recordings compressed this minute; this matters because one 59-minute recording and fifty 1-minute ones would otherwise skew the number either way. The metric appears only in minutes when compression actually happened.',
            ru: 'Сколько секунд реального времени уходит на сжатие звука перед отправкой в модель, в пересчёте на одну секунду самой записи — например, 5% означает, что минутный звонок сжимается за 3 секунды. Считается не по одной записи, а по сумме времени и сумме длительностей всех записей, сжатых за эту минуту, — это важно, потому что одна 59-минутная запись и пятьдесят 1-минутных иначе перекосили бы число в любую сторону. Метрика появляется только в минуты, когда сжатие реально происходило.',
          },
        }),
        metric('recognition_time_ratio', {
          label: { en: 'Recognition Time Ratio', ru: 'Доля времени распознавания' },
          color: MetricColor.Violet400,
          aggregation: 'avg',
          description: {
            en: 'How many seconds of real time the recognition request to OpenRouter itself takes per second of recording; for example, 50% means a one-minute call is recognized in about 30 seconds. As with convert_time_ratio, it is the ratio of total time to the total duration of all recordings in the minute, not an average over individual recordings, so short and long calls do not distort the number relative to each other. The metric appears only in minutes when at least one recording reached recognition.',
            ru: 'Сколько секунд реального времени уходит на сам запрос распознавания в OpenRouter, в пересчёте на одну секунду записи — например, 50% означает, что минутный звонок распознаётся примерно за 30 секунд. Как и у convert_time_ratio, это отношение суммы времени к сумме длительностей всех записей за минуту, а не среднее по отдельным записям — короткие и длинные звонки не искажают число друг относительно друга. Метрика появляется только в минуты, когда хотя бы одна запись дошла до этапа распознавания.',
          },
        }),
      ],
    },
    {
      id: 'reliability',
      label: { en: 'Reliability', ru: 'Надёжность' },
      metrics: [
        metric('application_errors', {
          label: { en: 'Application Errors', ru: 'Ошибки приложения' },
          color: MetricColor.Orange600,
          aggregation: 'sum',
          integerValued: true,
          description: {
            en: 'How many times this minute the application hit any error at all: a file failed to download from Disk, ffmpeg failed during compression, the model did not respond, the finished text failed to upload, or something else unexpected. Errors in this application are rare by nature, so they are deliberately not split by type here: any deviation from normal operation is important enough on its own to show up. Zero means everything works normally.',
            ru: 'Сколько раз за эту минуту приложение столкнулось с любой ошибкой — неважно какой: не скачался файл с Диска, не сработал ffmpeg при сжатии, модель не ответила, не загрузился готовый текст обратно, или что-то ещё непредвиденное. Ошибки в этом приложении — редкость по своей природе, поэтому здесь специально не разбито по типам: любое отклонение от нормальной работы достаточно важно само по себе, чтобы тут появиться. Ноль — всё работает штатно.',
          },
        }),
      ],
    },
  ],
};
