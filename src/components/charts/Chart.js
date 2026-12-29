import React, { useEffect, useRef } from 'react'
import ChartJS from 'chart.js/auto'

/*
 * Minimal React wrapper around Chart.js, replacing @coreui/react-chartjs (CChartBar...).
 * Same props as before: data, options, plugins. A new data or options object updates the
 * chart in place; new plugins recreate it (Chart.js reads inline plugins only at creation).
 */
const ChartCanvas = ({ type, data, options, plugins, className, ...rest }) => {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  // Pages often pass plugins={[myPlugin]}, a new array each render: key on the plugin ids
  // so the chart is only recreated when the plugins really change
  const pluginsRef = useRef(plugins)
  pluginsRef.current = plugins
  const pluginKey = (plugins || []).map((plugin) => plugin.id).join('|')

  useEffect(() => {
    chartRef.current = new ChartJS(canvasRef.current, {
      type,
      data,
      options,
      plugins: pluginsRef.current || [],
    })
    return () => {
      chartRef.current?.destroy()
      chartRef.current = null
    }
    // data and options are applied by the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, pluginKey])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.data = data
    chart.options = options || {}
    chart.update()
  }, [data, options])

  return <canvas ref={canvasRef} className={className} role="img" {...rest} />
}

export const BarChart = (props) => <ChartCanvas type="bar" {...props} />
export const PieChart = (props) => <ChartCanvas type="pie" {...props} />
export const LineChart = (props) => <ChartCanvas type="line" {...props} />
export const DoughnutChart = (props) => <ChartCanvas type="doughnut" {...props} />

export default ChartCanvas
