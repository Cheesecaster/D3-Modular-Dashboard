// ==========================================
// Data Generation Module
// ==========================================
function generateBarData() {
  const categories = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  return categories.map(c => ({
    category: c,
    value: Math.floor(Math.random() * 90) + 10
  }));
}

function generateLineData() {
  const data = [];
  let date = new Date(2023, 0, 1);
  let value = 50;
  for (let i = 0; i < 12; i++) {
    data.push({
      date: new Date(date),
      value: Math.max(10, value + (Math.random() * 40 - 20))
    });
    date.setMonth(date.getMonth() + 1);
  }
  return data;
}

// ==========================================
// Tooltip Module (Direct DOM Manipulation)
// ==========================================
const Tooltip = {
  el: null,
  init() {
    this.el = d3.select('body').append('div').attr('class', 'tooltip');
  },
  show(event, html) {
    this.el.html(html)
      .style('left', (event.pageX + 15) + 'px')
      .style('top', (event.pageY - 25) + 'px')
      .style('opacity', 1);
  },
  hide() {
    this.el.style('opacity', 0);
  }
};

// ==========================================
// Bar Chart Module
// ==========================================
class BarChart {
  constructor(container, width, height) {
    this.margin = { top: 20, right: 20, bottom: 40, left: 40 };
    this.width = width - this.margin.left - this.margin.right;
    this.height = height - this.margin.top - this.margin.bottom;

    this.svg = d3.select(container).append('svg')
      .attr('width', width).attr('height', height)
      .append('g').attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    this.x = d3.scaleBand().range([0, this.width]).padding(0.3);
    this.y = d3.scaleLinear().range([this.height, 0]);

    this.xAxis = this.svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${this.height})`);
    this.yAxis = this.svg.append('g').attr('class', 'axis');
  }

  update(data) {
    this.x.domain(data.map(d => d.category));
    this.y.domain([0, d3.max(data, d => d.value) * 1.1]);

    this.xAxis.transition().duration(750).call(d3.axisBottom(this.x));
    this.yAxis.transition().duration(750).call(d3.axisLeft(this.y).ticks(5));

    // D3 Enter/Update/Exit pattern using .join()
    this.svg.selectAll('.bar')
      .data(data, d => d.category)
      .join(
        enter => enter.append('rect').attr('class', 'bar')
          .attr('x', d => this.x(d.category))
          .attr('width', this.x.bandwidth())
          .attr('y', this.height)
          .attr('height', 0)
          .attr('rx', 4)
          .attr('fill', d => d3.interpolatePlasma(d.value / 100))
          .on('mouseover', (event, d) => Tooltip.show(event, `<strong>Category ${d.category}</strong><br>Value: ${d.value}`))
          .on('mouseout', () => Tooltip.hide())
          .call(e => e.transition().duration(750)
            .attr('y', d => this.y(d.value))
            .attr('height', d => this.height - this.y(d.value))),
        update => update
          .on('mouseover', (event, d) => Tooltip.show(event, `<strong>Category ${d.category}</strong><br>Value: ${d.value}`))
          .on('mouseout', () => Tooltip.hide())
          .call(u => u.transition().duration(750)
            .attr('x', d => this.x(d.category))
            .attr('width', this.x.bandwidth())
            .attr('y', d => this.y(d.value))
            .attr('height', d => this.height - this.y(d.value))
            .attr('fill', d => d3.interpolatePlasma(d.value / 100))),
        exit => exit
          .call(ex => ex.transition().duration(750)
            .attr('y', this.height)
            .attr('height', 0)
            .remove())
      );
  }
}

// ==========================================
// Line Chart Module
// ==========================================
class LineChart {
  constructor(container, width, height) {
    this.margin = { top: 20, right: 20, bottom: 40, left: 40 };
    this.width = width - this.margin.left - this.margin.right;
    this.height = height - this.margin.top - this.margin.bottom;

    this.svg = d3.select(container).append('svg')
      .attr('width', width).attr('height', height)
      .append('g').attr('transform', `translate(${this.margin.left},${this.margin.top})`);

    this.x = d3.scaleTime().range([0, this.width]);
    this.y = d3.scaleLinear().range([this.height, 0]);

    this.xAxis = this.svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${this.height})`);
    this.yAxis = this.svg.append('g').attr('class', 'axis');

    this.line = d3.line().x(d => this.x(d.date)).y(d => this.y(d.value)).curve(d3.curveMonotoneX);
    this.area = d3.area().x(d => this.x(d.date)).y0(this.height).y1(d => this.y(d.value)).curve(d3.curveMonotoneX);

    this.areaPath = this.svg.append('path').attr('class', 'area-path').attr('fill', 'rgba(52, 152, 219, 0.2)');
    this.linePath = this.svg.append('path').attr('class', 'line-path').attr('fill', 'none').attr('stroke', '#3498db').attr('stroke-width', 3);
  }

  update(data) {
    this.x.domain(d3.extent(data, d => d.date));
    this.y.domain([0, d3.max(data, d => d.value) * 1.2]);

    this.xAxis.transition().duration(750).call(d3.axisBottom(this.x).ticks(6));
    this.yAxis.transition().duration(750).call(d3.axisLeft(this.y).ticks(5));

    this.areaPath.datum(data).transition().duration(750).attr('d', this.area);
    this.linePath.datum(data).transition().duration(750).attr('d', this.line);

    // Direct DOM manipulation for data points
    this.svg.selectAll('.dot')
      .data(data, d => d.date)
      .join(
        enter => enter.append('circle').attr('class', 'dot')
          .attr('r', 5).attr('fill', '#fff').attr('stroke', '#3498db').attr('stroke-width', 2)
          .attr('cx', d => this.x(d.date)).attr('cy', this.height)
          .on('mouseover', (event, d) => Tooltip.show(event, `<strong>${d3.timeFormat('%b %Y')(d.date)}</strong><br>Value: ${d.value.toFixed(1)}`))
          .on('mouseout', () => Tooltip.hide())
          .call(e => e.transition().duration(750).attr('cy', d => this.y(d.value))),
        update => update
          .on('mouseover', (event, d) => Tooltip.show(event, `<strong>${d3.timeFormat('%b %Y')(d.date)}</strong><br>Value: ${d.value.toFixed(1)}`))
          .on('mouseout', () => Tooltip.hide())
          .call(u => u.transition().duration(750).attr('cx', d => this.x(d.date)).attr('cy', d => this.y(d.value))),
        exit => exit.call(ex => ex.transition().duration(750).attr('cy', this.height).remove())
      );
  }
}

// ==========================================
// Application Controller
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  Tooltip.init();
  
  // Instantiate modular chart components
  const barChart = new BarChart('#bar-chart', 500, 350);
  const lineChart = new LineChart('#line-chart', 500, 350);

  const render = () => {
    barChart.update(generateBarData());
    lineChart.update(generateLineData());
  };

  // Initial render
  render();

  // Bind interaction
  document.getElementById('updateBtn').addEventListener('click', render);
});