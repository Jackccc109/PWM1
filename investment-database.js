// 投资数据库管理系统
class InvestmentDatabase {
  constructor() {
    this.data = null;
    this.loading = false;
    this.lastUpdated = null;
  }

  // 解析 CSV 数据
  parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(header => header.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(value => value.trim());
      const row = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      data.push(row);
    }
    
    return data;
  }

  // 转换中文类型为英文
  convertTypeToEnglish(chineseType) {
    const typeMap = {
      '股票': 'stock',
      '基金': 'fund'
    };
    return typeMap[chineseType] || chineseType;
  }

  // 加载投资数据
  async loadData() {
    if (this.loading) return;
    
    this.loading = true;
    try {
      // 读取股票 CSV
      const stocksResponse = await fetch('data/stocks.csv');
      if (!stocksResponse.ok) {
        throw new Error('Failed to load stocks data');
      }
      const stocksCsv = await stocksResponse.text();
      const stocksData = this.parseCSV(stocksCsv);
      
      // 读取基金 CSV
      const fundsResponse = await fetch('data/funds.csv');
      if (!fundsResponse.ok) {
        throw new Error('Failed to load funds data');
      }
      const fundsCsv = await fundsResponse.text();
      const fundsData = this.parseCSV(fundsCsv);
      
      // 构建数据结构
      const stocks = {};
      stocksData.forEach(stock => {
        const code = stock['代码'];
        if (code) {
          stocks[code] = {
            name: stock['名称'] || '',
            code: code,
            type: this.convertTypeToEnglish(stock['类型']),
            exchange: stock['交易所'] || '',
            industry: stock['行业'] || '',
            market_cap: parseFloat(stock['市值']) || 0,
            price: parseFloat(stock['价格']) || 0
          };
        }
      });
      
      const funds = {};
      fundsData.forEach(fund => {
        const code = fund['代码'];
        if (code) {
          funds[code] = {
            name: fund['名称'] || '',
            code: code,
            type: this.convertTypeToEnglish(fund['类型']),
            category: fund['类别'] || '',
            nav: parseFloat(fund['净值']) || 0,
            one_year_return: parseFloat(fund['年化收益']) || 0,
            manager: fund['基金经理'] || ''
          };
        }
      });
      
      this.data = {
        stocks,
        funds,
        last_updated: new Date().toISOString()
      };
      
      this.lastUpdated = this.data.last_updated;
      
      console.log('✅ 投资数据加载成功', {
        stocks: Object.keys(this.data.stocks || {}).length,
        funds: Object.keys(this.data.funds || {}).length,
        lastUpdated: this.lastUpdated
      });
    } catch (error) {
      console.error('❌ 加载投资数据失败:', error);
      // 使用默认数据作为备份
      this.data = this.getDefaultData();
    } finally {
      this.loading = false;
    }
  }

  // 获取默认数据（作为备份）
  getDefaultData() {
    return {
      stocks: {
        '00700': { name: '腾讯控股', code: '00700', type: 'stock' },
        '09988': { name: '阿里巴巴-SW', code: '09988', type: 'stock' },
        '09618': { name: '京东集团-SW', code: '09618', type: 'stock' },
        '03690': { name: '美团-W', code: '03690', type: 'stock' },
        '02318': { name: '中国平安', code: '02318', type: 'stock' },
        '03968': { name: '招商银行', code: '03968', type: 'stock' },
        '000001': { name: '平安银行', code: '000001', type: 'stock' },
        '000002': { name: '万科A', code: '000002', type: 'stock' },
        '000858': { name: '五粮液', code: '000858', type: 'stock' },
        '600519': { name: '贵州茅台', code: '600519', type: 'stock' }
      },
      funds: {
        '110020': { name: '易方达沪深300ETF联接', code: '110020', type: 'fund' },
        '160706': { name: '嘉实沪深300指数', code: '160706', type: 'fund' },
        '000051': { name: '华夏沪深300指数', code: '000051', type: 'fund' },
        '110022': { name: '易方达消费行业', code: '110022', type: 'fund' },
        '163406': { name: '兴全合润分级', code: '163406', type: 'fund' },
        '001938': { name: '中欧时代先锋', code: '001938', type: 'fund' },
        '003095': { name: '中欧医疗健康', code: '003095', type: 'fund' },
        '000198': { name: '天弘余额宝货币', code: '000198', type: 'fund' }
      },
      last_updated: new Date().toISOString()
    };
  }

  // 搜索投资代码
  searchCode(code) {
    if (!this.data) {
      console.warn('投资数据未加载');
      return null;
    }

    code = code.trim();
    if (!code) return null;

    // 先精确匹配
    const exactMatch = this.getByCode(code);
    if (exactMatch) {
      return exactMatch;
    }

    // 再进行模糊匹配
    const fuzzyResults = this.fuzzySearch(code);
    return fuzzyResults.length > 0 ? fuzzyResults : null;
  }

  // 根据代码获取投资
  getByCode(code) {
    if (!this.data) return null;

    // 检查股票
    if (this.data.stocks && this.data.stocks[code]) {
      return this.data.stocks[code];
    }

    // 检查基金
    if (this.data.funds && this.data.funds[code]) {
      return this.data.funds[code];
    }

    return null;
  }

  // 模糊搜索
  fuzzySearch(keyword) {
    if (!this.data) return [];

    const results = [];
    const keywordLower = keyword.toLowerCase();

    // 搜索股票
    if (this.data.stocks) {
      Object.values(this.data.stocks).forEach(stock => {
        if (stock.name.toLowerCase().includes(keywordLower) || 
            stock.code.includes(keyword)) {
          results.push(stock);
        }
      });
    }

    // 搜索基金
    if (this.data.funds) {
      Object.values(this.data.funds).forEach(fund => {
        if (fund.name.toLowerCase().includes(keywordLower) || 
            fund.code.includes(keyword)) {
          results.push(fund);
        }
      });
    }

    return results.slice(0, 10); // 最多返回10个结果
  }

  // 获取所有投资
  getAllInvestments() {
    if (!this.data) return { stocks: {}, funds: {} };
    return { stocks: this.data.stocks, funds: this.data.funds };
  }

  // 获取股票列表
  getStocks() {
    return this.data?.stocks || {};
  }

  // 获取基金列表
  getFunds() {
    return this.data?.funds || {};
  }

  // 统计信息
  getStats() {
    if (!this.data) {
      return {
        totalStocks: 0,
        totalFunds: 0,
        totalInvestments: 0,
        lastUpdated: null
      };
    }

    const stocksCount = Object.keys(this.data.stocks || {}).length;
    const fundsCount = Object.keys(this.data.funds || {}).length;

    return {
      totalStocks: stocksCount,
      totalFunds: fundsCount,
      totalInvestments: stocksCount + fundsCount,
      lastUpdated: this.lastUpdated
    };
  }

  // 导出数据
  exportData() {
    return JSON.stringify(this.data, null, 2);
  }

  // 导入数据
  importData(jsonData) {
    try {
      const data = JSON.parse(jsonData);
      this.data = data;
      this.lastUpdated = new Date().toISOString();
      console.log('✅ 投资数据导入成功');
      return true;
    } catch (error) {
      console.error('❌ 导入投资数据失败:', error);
      return false;
    }
  }

  // 检查数据是否需要更新
  async checkForUpdates() {
    try {
      const response = await fetch('data/investments.json', {
        method: 'HEAD'
      });
      
      const lastModified = response.headers.get('last-modified');
      if (lastModified) {
        const lastModifiedDate = new Date(lastModified);
        const currentDataDate = this.lastUpdated ? new Date(this.lastUpdated) : null;
        
        if (!currentDataDate || lastModifiedDate > currentDataDate) {
          console.log('📊 发现新的投资数据，正在更新...');
          await this.loadData();
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('❌ 检查数据更新失败:', error);
      return false;
    }
  }
}

// 导出单例实例
const investmentDatabase = new InvestmentDatabase();

// 初始化时加载数据
document.addEventListener('DOMContentLoaded', async () => {
  await investmentDatabase.loadData();
  
  // 定期检查数据更新（每小时）
  setInterval(() => {
    investmentDatabase.checkForUpdates();
  }, 60 * 60 * 1000);
});

// 全局导出
globalThis.InvestmentDatabase = InvestmentDatabase;
globalThis.investmentDatabase = investmentDatabase;
