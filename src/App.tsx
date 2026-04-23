import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Receipt as ReceiptIcon, 
  Download, 
  Plus, 
  Trash2, 
  History
} from 'lucide-react';
import { format } from 'date-fns';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { cn } from '@/src/lib/utils';
import { CLAUDE_MODELS, type ClaudeModel } from '@/src/lib/constants';

interface Transaction {
  id: string;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  timestamp: Date;
  inputPriceAtTime: number;
  outputPriceAtTime: number;
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [currentModelId, setCurrentModelId] = useState(CLAUDE_MODELS[0].id);
  const [inputTokens, setInputTokens] = useState<string>('');
  const [outputTokens, setOutputTokens] = useState<string>('');
  const [inputUnitPrice, setInputUnitPrice] = useState<string>(CLAUDE_MODELS[0].inputPricePerMillion.toString());
  const [outputUnitPrice, setOutputUnitPrice] = useState<string>(CLAUDE_MODELS[0].outputPricePerMillion.toString());
  const [exchangeRate, setExchangeRate] = useState<number>(7.24); // USD to CNY
  const [taxRate, setTaxRate] = useState<number>(6);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const receiptRef = useRef<HTMLDivElement>(null);

  // Sync price when model changes
  const handleModelChange = (id: string) => {
    const model = CLAUDE_MODELS.find(m => m.id === id)!;
    setCurrentModelId(id);
    setInputUnitPrice(model.inputPricePerMillion.toString());
    setOutputUnitPrice(model.outputPricePerMillion.toString());
  };

  const calculateCost = (tx: Transaction) => {
    // Note: In a real app, you might want to store the unit prices at the time of transaction
    // For this version, we'll store them in the transaction object to ensure historic accuracy on the receipt
    return {
      inputCost: (tx.inputTokens / 1_000_000) * tx.inputPriceAtTime,
      outputCost: (tx.outputTokens / 1_000_000) * tx.outputPriceAtTime,
      total: ((tx.inputTokens / 1_000_000) * tx.inputPriceAtTime) + ((tx.outputTokens / 1_000_000) * tx.outputPriceAtTime)
    };
  };

  const subtotal = transactions.reduce((acc, tx) => acc + calculateCost(tx).total, 0);
  const taxAmount = subtotal * (taxRate / 100);
  const totalCostUSD = subtotal + taxAmount;
  const totalCostCNY = totalCostUSD * exchangeRate;

  const handleAddTransaction = () => {
    if (!inputTokens && !outputTokens) return;
    
    const newTx: Transaction & { inputPriceAtTime: number, outputPriceAtTime: number } = {
      id: Math.random().toString(36).substr(2, 9),
      modelId: currentModelId,
      inputTokens: parseInt(inputTokens) || 0,
      outputTokens: parseInt(outputTokens) || 0,
      timestamp: new Date(),
      inputPriceAtTime: parseFloat(inputUnitPrice) || 0,
      outputPriceAtTime: parseFloat(outputUnitPrice) || 0,
    };

    setTransactions([...transactions, newTx] as any);
    setInputTokens('');
    setOutputTokens('');
  };

  const formatCurrency = (usd: number) => {
    const cny = usd * exchangeRate;
    return `¥${cny.toFixed(3)} / $${usd.toFixed(4)}`;
  };

  const handleRemoveTransaction = (id: string) => {
    setTransactions(transactions.filter(t => t.id !== id));
  };

  const exportPDF = async () => {
    if (!receiptRef.current) return;
    setIsGenerating(true);
    
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 3, // 高质量导出
        backgroundColor: '#121214',
        logging: false,
        useCORS: true,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width / 3, canvas.height / 3],
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width / 3, canvas.height / 3);
      pdf.save(`AI算力收条-${format(new Date(), 'yyyyMMdd')}.pdf`);
    } catch (error) {
      console.error('Failed to generate PDF', error);
      alert('导出PDF失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f10] text-[#e0e0e0] flex flex-col md:flex-row overflow-hidden">
      {/* Left Sidebar: Controls & Stats */}
      <div className="w-full md:w-96 bg-[#161618] border-r border-[#2a2a2c] p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-6">
          <header className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center text-black font-bold text-xl font-serif">算</div>
            <h1 className="text-xl font-semibold tracking-tight">AI 模型算力账单</h1>
          </header>

          <div className="space-y-4">
            <div className="p-4 bg-[#1f1f22] rounded-xl border border-[#2a2a2c]">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">当前会话总计 (含税)</p>
              <p className="text-2xl font-mono text-amber-500 leading-none tracking-tighter mb-1">¥{totalCostCNY.toFixed(2)}</p>
              <p className="text-sm font-mono text-gray-400 opacity-60">${totalCostUSD.toFixed(4)}</p>
            </div>

            <div className="space-y-4 bg-[#1f1f22]/50 p-4 rounded-xl border border-[#2a2a2c]/50">
              <div className="space-y-2">
                <label className="text-[10px] text-zinc-500 uppercase tracking-widest">选择模型 (预设价格)</label>
                <select 
                  value={currentModelId}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 transition-all text-gray-300"
                >
                  {CLAUDE_MODELS.map(m => (
                    <option key={m.id} value={m.id}>[{m.provider}] {m.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">输入单价 ($/M)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={inputUnitPrice}
                    onChange={(e) => setInputUnitPrice(e.target.value)}
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">输出单价 ($/M)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={outputUnitPrice}
                    onChange={(e) => setOutputUnitPrice(e.target.value)}
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">输入 Token</label>
                  <input
                    type="number"
                    value={inputTokens}
                    onChange={(e) => setInputTokens(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">输出 Token</label>
                  <input
                    type="number"
                    value={outputTokens}
                    onChange={(e) => setOutputTokens(e.target.value)}
                    placeholder="0"
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">汇率 (USD ➜ CNY)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] text-zinc-500 uppercase tracking-widest">自定义税率 (%)</label>
                  <input
                    type="number"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#161618] border border-[#2a2a2c] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono transition-all"
                  />
                </div>
              </div>

              <button
                onClick={handleAddTransaction}
                className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded-lg transition-all flex items-center justify-center gap-2 text-xs"
              >
                <Plus className="w-3 h-3" />
                入账明细
              </button>
            </div>
            
            <div className="space-y-4 pt-4 border-t border-[#2a2a2c]">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-zinc-500 uppercase tracking-widest font-serif">近期记录</label>
                <span className="text-[10px] text-zinc-600 uppercase">数量: {transactions.length}</span>
              </div>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar font-serif">
                <AnimatePresence initial={false}>
                  {transactions.map((tx) => {
                    const m = CLAUDE_MODELS.find(mod => mod.id === tx.modelId)!;
                    const cost = calculateCost(tx);
                    return (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex justify-between items-center p-3 hover:bg-[#252528] rounded cursor-default transition-colors border-l-2 border-amber-500 bg-[#1f1f22] group"
                      >
                        <div className="flex flex-col">
                          <span className="text-gray-300 text-xs font-semibold">{m.name}</span>
                          <span className="text-[9px] text-zinc-500 font-mono leading-none mt-1">
                            {tx.inputTokens.toLocaleString()} I / {tx.outputTokens.toLocaleString()} O
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono text-amber-500 tracking-tighter">${cost.total.toFixed(4)}</span>
                          <button onClick={() => handleRemoveTransaction(tx.id)} className="text-zinc-600 hover:text-red-400">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {transactions.length === 0 && (
                  <p className="text-center text-[10px] text-zinc-600 py-6">暂无入账数据</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3 mt-8">
          <button 
            onClick={exportPDF}
            disabled={transactions.length === 0 || isGenerating}
            className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl transition-all shadow-lg shadow-amber-500/10 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isGenerating ? <div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" /> : <Download className="w-5 h-5" />}
            导出 PDF 电子收据
          </button>
          <p className="text-[10px] text-center text-zinc-600 uppercase tracking-widest leading-loose">AI 模型算力账单系统 v3.2.0</p>
        </div>
      </div>

      {/* Main Content: The Receipt Preview */}
      <div className="flex-1 bg-[#121214] flex items-center justify-center relative overflow-hidden p-4">
        {/* Decorative Background Elements */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-amber-500/5 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-20 left-20 w-80 h-80 bg-blue-500/5 rounded-full blur-[120px]"></div>

        {/* The Thermal Receipt - Optimized Aspect Ratio */}
        <div className="w-full max-w-[440px] max-h-[92vh] flex flex-col justify-start">
          <motion.div 
            ref={receiptRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#f8f8f2] text-black shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] transform -rotate-1 relative mx-auto overflow-hidden shrink-0"
          >
            {/* Jagged Top */}
            <div className="absolute -top-2 left-0 w-full h-2 flex rotate-180">
              <div className="flex-1 h-full jagged-edge"></div>
            </div>

            <div className="p-8 font-serif leading-relaxed min-h-[600px] flex flex-col">
              <div className="text-center mb-8">
                <p className="text-xl font-bold tracking-[0.15em] mb-2">智算时代 · 算力消费凭证</p>
                <p className="text-[10px] uppercase text-zinc-600 tracking-[0.25em] border-y border-zinc-200 py-1 font-sans">AI Computation Service Receipt</p>
                <div className="text-[10px] text-zinc-500 flex flex-col gap-1 mt-4 text-left font-mono">
                  <p>账单单号: #AIS-{Math.floor(Math.random()*1000000).toString().padStart(6, '0')}</p>
                  <p>算力节点: QUANTUM-EDGE-GATEWAY</p>
                </div>
              </div>

              <div className="border-b border-dashed border-zinc-400 mb-6"></div>
              
              <div className="space-y-1 text-[11px] mb-6">
                <div className="flex justify-between">
                  <span className="font-bold">账单日期:</span>
                  <span>{format(new Date(), 'yyyy年MM月dd日')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold">生成时间:</span>
                  <span>{format(new Date(), 'HH:mm:ss')}</span>
                </div>
              </div>

              <div className="border-b border-dashed border-zinc-400 mb-6 underline-offset-4"></div>

              {/* Items Detail */}
              <div className="space-y-8 mb-10 flex-1">
                {transactions.map((tx) => {
                  const m = CLAUDE_MODELS.find(mod => mod.id === tx.modelId)!;
                  const cost = calculateCost(tx);
                  return (
                    <div key={tx.id} className="space-y-3">
                      <div className="flex justify-between items-start border-b border-zinc-200 pb-1">
                        <span className="font-bold text-[13px] leading-tight">
                          {m.name}
                        </span>
                        <div className="text-right">
                          <p className="font-mono font-bold text-[13px]">¥{(cost.total * exchangeRate).toFixed(3)}</p>
                          <p className="font-mono text-[9px] text-zinc-400 leading-none">${cost.total.toFixed(4)}</p>
                        </div>
                      </div>
                      <div className="text-[10px] text-zinc-600 space-y-1.5 pl-3 border-l-2 border-zinc-300 font-mono">
                        <div className="flex justify-between">
                          <span>输入 Token:</span>
                          <span className="text-zinc-900">{tx.inputTokens.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>输入单价:</span>
                          <span className="text-zinc-400 bg-zinc-100 px-1 rounded-sm">¥{(tx.inputPriceAtTime * exchangeRate).toFixed(2)}/$/{tx.inputPriceAtTime.toFixed(2)} /M</span>
                        </div>
                        <div className="flex justify-between">
                          <span>输出 Token:</span>
                          <span className="text-zinc-900">{tx.outputTokens.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>输出单价:</span>
                          <span className="text-zinc-400 bg-zinc-100 px-1 rounded-sm">¥{(tx.outputPriceAtTime * exchangeRate).toFixed(2)}/$/{tx.outputPriceAtTime.toFixed(2)} /M</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {transactions.length === 0 && (
                  <div className="py-20 text-center text-zinc-300 text-[10px] tracking-[0.4em] font-serif uppercase">
                    No Computation Records
                  </div>
                )}
              </div>

              <div className="mt-auto border-t-2 border-zinc-800 pt-6 space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-500">消耗总算力 (Total Tokens):</span>
                  <span className="font-mono font-bold">{transactions.reduce((acc, tx) => acc + tx.inputTokens + tx.outputTokens, 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-500">不含税金额 (Subtotal):</span>
                  <span className="font-mono">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-zinc-500">
                  <span>服务税 (Tax @ {taxRate}%):</span>
                  <span className="font-mono">{formatCurrency(taxAmount)}</span>
                </div>
                <div className="flex justify-between pt-4 border-t border-zinc-200 mt-2 items-baseline">
                  <span className="text-lg font-bold">应付总额</span>
                  <div className="text-right">
                    <span className="bg-zinc-900 text-white px-3 py-1 text-2xl font-bold tracking-tighter font-mono inline-block mb-1">
                      ¥{totalCostCNY.toFixed(2)}
                    </span>
                    <p className="font-mono text-zinc-500 font-bold text-[10px]">TOTAL: ${totalCostUSD.toFixed(4)}</p>
                  </div>
                </div>
              </div>

              {/* Footer Section */}
              <div className="text-center pt-10 space-y-8">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-64 h-12 bg-[repeating-linear-gradient(90deg,#000,#000_1px,#fff_1px,#fff_4px)] opacity-90"></div>
                  <p className="text-[9px] tracking-[0.8em] font-bold font-mono text-zinc-400">HASH-ID-SYNC-0x92F1</p>
                </div>
                <div className="text-[10px] text-zinc-500 space-y-2 font-serif">
                  <p>算力服务一经购买消耗 概不退费</p>
                  <p>感谢您对 AI 模型生态建设的支持</p>
                  <p className="pt-4 italic text-[11px] text-zinc-800">" 每一个 Token 都在创造新的可能 "</p>
                </div>
                <div className="text-xs font-bold tracking-[0.5em] text-zinc-200 py-3">
                  ********************
                </div>
              </div>
            </div>

            {/* Jagged Bottom */}
            <div className="absolute -bottom-2 left-0 w-full h-2 flex">
              <div className="flex-1 h-full jagged-edge"></div>
            </div>
          </motion.div>
        </div>

        {/* UI Tooltip/Indicator */}
        <div className="absolute bottom-10 right-10 flex items-center gap-3 bg-[#161618] px-5 py-2.5 rounded-full border border-[#2a2a2c] shadow-2xl">
          <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse shadow-[0_0_12px_rgba(245,158,11,0.6)]"></div>
          <span className="text-xs text-zinc-400 font-mono tracking-widest uppercase">Global Ledger Active</span>
        </div>
      </div>
    </div>
  );
}
