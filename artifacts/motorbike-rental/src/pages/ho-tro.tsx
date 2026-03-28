import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { Navbar } from "@/components/layout/Navbar";
import {
  MessageSquare, Ticket, Phone, Mail, Send, Plus, Clock,
  CheckCircle, AlertTriangle, ChevronRight, X,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function fmtTime(d: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(d: string | Date) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}

const TICKET_STATUS: Record<string, { label: string; color: string; icon: any }> = {
  cho_tiep_nhan: { label: "Chờ tiếp nhận", color: "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-300", icon: Clock },
  dang_xu_ly: { label: "Đang xử lý", color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300", icon: AlertTriangle },
  da_dong: { label: "Đã đóng", color: "text-gray-500 bg-gray-50 dark:bg-gray-700/30 dark:text-gray-400", icon: CheckCircle },
};

type Tab = "chat" | "ticket" | "lien-he";

export default function HoTroPage() {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<Tab>("chat");

  // Chat state
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const msgEndRef = useRef<HTMLDivElement>(null);

  // Ticket state
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketDetail, setTicketDetail] = useState<any>(null);
  const [ticketReply, setTicketReply] = useState("");
  const [form, setForm] = useState({ tieu_de: "", noi_dung: "", do_uu_tien: "binh_thuong" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  const loadMessages = async () => {
    if (!isAuthenticated) return;
    setLoadingMsgs(true);
    try {
      const r = await fetch(`${API}/tinnhan/mine`);
      const d = await r.json();
      setMessages(d.data || []);
    } catch { setMessages([]); } finally { setLoadingMsgs(false); }
  };

  const loadTickets = async () => {
    if (!isAuthenticated) return;
    setLoadingTickets(true);
    try {
      const r = await fetch(`${API}/ticket?limit=20`);
      const d = await r.json();
      setTickets(d.data || []);
    } catch { setTickets([]); } finally { setLoadingTickets(false); }
  };

  const openTicket = async (t: any) => {
    setSelectedTicket(t);
    try {
      const r = await fetch(`${API}/ticket/${t.id_ticket}`);
      const d = await r.json();
      setTicketDetail(d);
    } catch { setTicketDetail(null); }
  };

  useEffect(() => { if (activeTab === "chat") loadMessages(); }, [activeTab, isAuthenticated]);
  useEffect(() => { if (activeTab === "ticket") loadTickets(); }, [activeTab, isAuthenticated]);
  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendChat = async () => {
    if (!chatMsg.trim() || !isAuthenticated) return;
    const txt = chatMsg; setChatMsg("");
    const temp = { id_chat: Date.now(), noi_dung: txt, id_khach: user?.id_khach, thoi_gian_gui: new Date().toISOString() };
    setMessages(p => [...p, temp]);
    try {
      await fetch(`${API}/tinnhan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noi_dung: txt }) });
      await loadMessages();
    } catch { }
  };

  const createTicket = async () => {
    if (!form.tieu_de || !form.noi_dung || !isAuthenticated) return;
    setSubmitting(true);
    try {
      await fetch(`${API}/ticket`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      setSuccess("Ticket đã được tạo thành công! Nhân viên sẽ phản hồi sớm nhất có thể.");
      setForm({ tieu_de: "", noi_dung: "", do_uu_tien: "binh_thuong" });
      setShowNewTicket(false);
      await loadTickets();
    } catch { setSuccess(""); } finally { setSubmitting(false); }
  };

  const sendTicketReply = async () => {
    if (!ticketReply.trim() || !selectedTicket) return;
    await fetch(`${API}/ticket/${selectedTicket.id_ticket}/reply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noi_dung: ticketReply }) });
    setTicketReply(""); await openTicket(selectedTicket);
  };

  const TABS: { id: Tab; label: string; icon: any }[] = [
    { id: "chat", label: "Nhắn tin trực tiếp", icon: MessageSquare },
    { id: "ticket", label: "Gửi yêu cầu", icon: Ticket },
    { id: "lien-he", label: "Liên hệ", icon: Phone },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="pt-20 max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Hỗ trợ khách hàng</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Chúng tôi luôn sẵn sàng giúp đỡ bạn</p>
        </div>

        {!isAuthenticated && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-5 mb-6 flex items-center gap-4">
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
            <div>
              <p className="font-medium text-yellow-800 dark:text-yellow-200">Cần đăng nhập để sử dụng dịch vụ hỗ trợ</p>
              <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-0.5">
                <button onClick={() => setLocation("/dang-nhap")} className="underline font-medium">Đăng nhập ngay</button> để nhắn tin và gửi yêu cầu hỗ trợ.
              </p>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
            <p className="text-green-800 dark:text-green-200 text-sm">{success}</p>
            <button onClick={() => setSuccess("")} className="ml-auto text-green-600"><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex gap-1 mb-6 bg-white dark:bg-gray-800 rounded-xl p-1.5 border dark:border-gray-700 w-fit shadow-sm">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? "bg-primary text-white shadow-sm" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "chat" && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 shadow-sm overflow-hidden" style={{ height: "520px" }}>
            <div className="px-5 py-4 border-b dark:border-gray-700 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Chat với nhân viên</h3>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" /><span className="text-xs text-green-600 dark:text-green-400">Đang hoạt động</span></div>
              </div>
            </div>
            <div className="flex flex-col h-[calc(100%-73px)]">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50/50 dark:bg-gray-900/30">
                {!isAuthenticated ? (
                  <div className="flex items-center justify-center h-full text-gray-400 text-sm">Vui lòng đăng nhập để chat</div>
                ) : loadingMsgs ? (
                  <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-sm">Bắt đầu cuộc trò chuyện!</p>
                    <p className="text-xs mt-1">Nhân viên sẽ phản hồi trong thời gian sớm nhất</p>
                  </div>
                ) : (
                  messages.map((m, i) => {
                    const isMe = !!m.id_khach && !m.id_nhanvien;
                    return (
                      <div key={m.id_chat || i} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        {!isMe && (
                          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">NV</div>
                        )}
                        <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isMe ? "bg-primary text-white rounded-br-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm border dark:border-gray-700"}`}>
                          {!isMe && <p className="text-xs font-semibold mb-1 opacity-70">{m.ten_nhanvien || "Nhân viên"}</p>}
                          <p>{m.noi_dung}</p>
                          <p className={`text-xs mt-1 ${isMe ? "text-white/70" : "text-gray-400"}`}>{fmtTime(m.thoi_gian_gui)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={msgEndRef} />
              </div>
              <div className="px-5 py-3 border-t dark:border-gray-700 flex gap-2 bg-white dark:bg-gray-800">
                <input value={chatMsg} onChange={e => setChatMsg(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendChat())}
                  disabled={!isAuthenticated}
                  placeholder={isAuthenticated ? "Nhập tin nhắn..." : "Đăng nhập để nhắn tin"}
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50" />
                <button onClick={sendChat} disabled={!chatMsg.trim() || !isAuthenticated}
                  className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 transition-colors flex-shrink-0">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "ticket" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">Yêu cầu hỗ trợ</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">Tạo yêu cầu khi cần hỗ trợ chi tiết</p>
              </div>
              {isAuthenticated && (
                <button onClick={() => setShowNewTicket(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors">
                  <Plus className="w-4 h-4" />Tạo yêu cầu mới
                </button>
              )}
            </div>

            {showNewTicket && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-6 mb-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-gray-900 dark:text-white">Tạo yêu cầu hỗ trợ mới</h4>
                  <button onClick={() => setShowNewTicket(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tiêu đề <span className="text-red-500">*</span></label>
                  <input value={form.tieu_de} onChange={e => setForm(p => ({ ...p, tieu_de: e.target.value }))} placeholder="Mô tả ngắn gọn vấn đề của bạn"
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nội dung <span className="text-red-500">*</span></label>
                  <textarea value={form.noi_dung} onChange={e => setForm(p => ({ ...p, noi_dung: e.target.value }))} rows={4} placeholder="Mô tả chi tiết vấn đề, lỗi hoặc yêu cầu của bạn..."
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mức độ ưu tiên</label>
                  <select value={form.do_uu_tien} onChange={e => setForm(p => ({ ...p, do_uu_tien: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                    <option value="thap">Thấp – Có thể chờ</option>
                    <option value="binh_thuong">Bình thường</option>
                    <option value="cao">Cao – Cần xử lý sớm</option>
                    <option value="khan_cap">Khẩn cấp</option>
                  </select>
                </div>
                <div className="flex gap-3 justify-end">
                  <button onClick={() => setShowNewTicket(false)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">Hủy</button>
                  <button onClick={createTicket} disabled={!form.tieu_de || !form.noi_dung || submitting}
                    className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
                    Gửi yêu cầu
                  </button>
                </div>
              </div>
            )}

            {!isAuthenticated ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-10 text-center text-gray-400">
                <Ticket className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Đăng nhập để xem và quản lý yêu cầu hỗ trợ</p>
              </div>
            ) : loadingTickets ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
            ) : (
              <div className="flex gap-4">
                <div className={`${selectedTicket ? "w-1/2" : "w-full"} space-y-3`}>
                  {tickets.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-10 text-center text-gray-400">
                      <Ticket className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Chưa có yêu cầu hỗ trợ nào</p>
                      <button onClick={() => setShowNewTicket(true)} className="mt-3 text-primary text-sm underline">Tạo yêu cầu đầu tiên</button>
                    </div>
                  ) : tickets.map(t => {
                    const statusInfo = TICKET_STATUS[t.trang_thai] || TICKET_STATUS.cho_tiep_nhan;
                    const Icon = statusInfo.icon;
                    return (
                      <div key={t.id_ticket} onClick={() => openTicket(t)}
                        className={`bg-white dark:bg-gray-800 rounded-xl border transition-all cursor-pointer hover:shadow-md ${selectedTicket?.id_ticket === t.id_ticket ? "border-primary/50 shadow-md" : "dark:border-gray-700"}`}>
                        <div className="px-5 py-4 flex items-start gap-4">
                          <div className={`p-2 rounded-lg ${statusInfo.color} flex-shrink-0`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-medium text-sm text-gray-900 dark:text-white truncate">{t.tieu_de}</h4>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${statusInfo.color}`}>{statusInfo.label}</span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">#{t.id_ticket} · {fmtDate(t.thoi_gian_tao)}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedTicket && (
                  <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 overflow-hidden flex flex-col" style={{ maxHeight: "500px" }}>
                    <div className="px-5 py-4 border-b dark:border-gray-700 flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{selectedTicket.tieu_de}</h4>
                        <span className={`text-xs ${(TICKET_STATUS[selectedTicket.trang_thai] || TICKET_STATUS.cho_tiep_nhan).color} px-2 py-0.5 rounded-full`}>
                          {(TICKET_STATUS[selectedTicket.trang_thai] || TICKET_STATUS.cho_tiep_nhan).label}
                        </span>
                      </div>
                      <button onClick={() => { setSelectedTicket(null); setTicketDetail(null); }} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50/50 dark:bg-gray-900/30">
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border dark:border-gray-700 text-sm">
                        <p className="text-xs text-gray-500 font-medium mb-1">Yêu cầu ban đầu:</p>
                        <p className="text-gray-700 dark:text-gray-300">{ticketDetail?.noi_dung || selectedTicket.noi_dung}</p>
                      </div>
                      {(ticketDetail?.phan_hoi || []).map((p: any, i: number) => (
                        <div key={i} className={`flex ${p.nguoi_gui === "khach" ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${p.nguoi_gui === "khach" ? "bg-primary text-white rounded-br-sm" : "bg-white dark:bg-gray-800 border dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-bl-sm"}`}>
                            {p.nguoi_gui !== "khach" && <p className="text-xs font-semibold mb-1 text-gray-400">Nhân viên hỗ trợ</p>}
                            <p>{p.noi_dung}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {selectedTicket.trang_thai !== "da_dong" && (
                      <div className="px-5 py-3 border-t dark:border-gray-700 flex gap-2 bg-white dark:bg-gray-800">
                        <input value={ticketReply} onChange={e => setTicketReply(e.target.value)}
                          onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendTicketReply())}
                          placeholder="Phản hồi thêm thông tin..." className="flex-1 px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                        <button onClick={sendTicketReply} disabled={!ticketReply.trim()} className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center disabled:opacity-40 flex-shrink-0">
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "lien-he" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                <Phone className="w-7 h-7 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Điện thoại</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">Hỗ trợ 24/7</p>
              <a href="tel:0901234567" className="text-xl font-bold text-primary hover:underline">0901 234 567</a>
              <p className="text-xs text-gray-400 mt-2">Thứ 2 – Thứ 7: 7:00 – 22:00</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
                <Mail className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Email</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">Phản hồi trong 24h</p>
              <a href="mailto:hotro@motorent.vn" className="text-base font-bold text-primary hover:underline">hotro@motorent.vn</a>
              <p className="text-xs text-gray-400 mt-2">Tất cả các ngày trong tuần</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-7 h-7 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">Chat trực tiếp</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">Phản hồi ngay lập tức</p>
              <button onClick={() => setActiveTab("chat")} className="text-base font-bold text-primary hover:underline">Bắt đầu chat</button>
              <p className="text-xs text-gray-400 mt-2">7:00 – 22:00 hàng ngày</p>
            </div>
            <div className="md:col-span-3 bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Câu hỏi thường gặp</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { q: "Làm thế nào để đặt xe?", a: "Chọn xe từ trang danh sách, chọn ngày thuê và nhấn Đặt xe. Sau đó điền thông tin và xác nhận." },
                  { q: "Tôi cần chuẩn bị giấy tờ gì?", a: "CCCD/CMND và Giấy phép lái xe còn hiệu lực. Upload lên hệ thống khi đặt xe." },
                  { q: "Có thể hủy đơn thuê không?", a: "Bạn có thể hủy đơn thuê trước 24h so với ngày nhận xe. Sau đó liên hệ nhân viên để được hỗ trợ." },
                  { q: "Phương thức thanh toán nào được chấp nhận?", a: "Hệ thống hỗ trợ thanh toán tiền mặt tại quầy và chuyển khoản ngân hàng." },
                ].map((faq, i) => (
                  <div key={i} className="p-4 bg-gray-50 dark:bg-gray-750 rounded-xl">
                    <p className="font-medium text-sm text-gray-900 dark:text-white mb-1.5">{faq.q}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
