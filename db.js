// GymPro Prototype v0.1 — localStorage Database
const DB = {
  init() {
    if (localStorage.getItem('gp_members')) return;
    const now = new Date();
    const month = new Date(now); month.setMonth(month.getMonth() + 1);

    localStorage.setItem('gp_members', JSON.stringify([
      { id: 1, memberId: 'GP-0001', fullName: 'Admin User', email: 'admin@gympro.com', password: 'admin123', phone: '0100000001', role: 'admin', subscriptionPlan: 'none', subscriptionStatus: 'inactive', subscriptionStart: null, subscriptionEnd: null, createdAt: now.toISOString() },
      { id: 2, memberId: 'GP-0002', fullName: 'Receptionist', email: 'receptionist@gympro.com', password: 'recep123', phone: '0100000002', role: 'receptionist', subscriptionPlan: 'none', subscriptionStatus: 'inactive', subscriptionStart: null, subscriptionEnd: null, createdAt: now.toISOString() },
      { id: 3, memberId: 'GP-0003', fullName: 'Ahmed Hassan', email: 'ahmed@gympro.com', password: 'member123', phone: '0100000003', role: 'member', subscriptionPlan: 'monthly', subscriptionStatus: 'active', subscriptionStart: now.toISOString(), subscriptionEnd: month.toISOString(), createdAt: now.toISOString() },
      { id: 4, memberId: 'GP-0004', fullName: 'Sara Ali', email: 'sara@gympro.com', password: 'member123', phone: '0100000004', role: 'member', subscriptionPlan: 'annual', subscriptionStatus: 'active', subscriptionStart: now.toISOString(), subscriptionEnd: new Date(now.getFullYear()+1, now.getMonth(), now.getDate()).toISOString(), createdAt: now.toISOString() },
    ]));

    const att = [
      { id: 1, memberId: 3, checkInTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 15).toISOString(), checkInMethod: 'manual_id', checkedInBy: 'Receptionist' },
      { id: 2, memberId: 4, checkInTime: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 30).toISOString(), checkInMethod: 'manual_phone', checkedInBy: 'Receptionist' },
    ];
    localStorage.setItem('gp_attendance', JSON.stringify(att));
  },

  _members() { return JSON.parse(localStorage.getItem('gp_members') || '[]'); },
  _saveMembers(m) { localStorage.setItem('gp_members', JSON.stringify(m)); },
  _attendance() { return JSON.parse(localStorage.getItem('gp_attendance') || '[]'); },
  _saveAttendance(a) { localStorage.setItem('gp_attendance', JSON.stringify(a)); },
  _nextId(arr) { return arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1; },
  _today() { const d = new Date(); d.setHours(0,0,0,0); return d; },

  login(email, password) {
    const m = this._members().find(x => x.email === email && x.password === password);
    if (!m) return { error: 'Invalid email or password' };
    const { password: _, ...safe } = m;
    const token = 'tok_' + Date.now();
    localStorage.setItem('gp_session', JSON.stringify({ token, member: safe }));
    return { token, member: safe };
  },

  logout() { localStorage.removeItem('gp_session'); },

  getMe(id) {
    const m = this._members().find(x => x.id === Number(id));
    if (!m) return null;
    const { password: _, ...safe } = m;
    return safe;
  },

  getMembers() {
    return this._members().map(({ password, ...m }) => m);
  },

  getMember(id) {
    const m = this._members().find(x => x.id === Number(id));
    if (!m) return null;
    const { password, ...safe } = m;
    return safe;
  },

  updateSubscription(id, data) {
    const members = this._members();
    const idx = members.findIndex(x => x.id === Number(id));
    if (idx === -1) return null;
    Object.assign(members[idx], data);
    this._saveMembers(members);
    const { password, ...safe } = members[idx];
    return safe;
  },

  deleteMember(id) {
    this._saveMembers(this._members().filter(x => x.id !== Number(id)));
    this._saveAttendance(this._attendance().filter(x => x.memberId !== Number(id)));
    return true;
  },

  getStats() {
    const m = this._members();
    return {
      total: m.length,
      active: m.filter(x => x.subscriptionStatus === 'active').length,
      inactive: m.filter(x => x.subscriptionStatus === 'inactive').length,
      expired: m.filter(x => x.subscriptionStatus === 'expired').length,
      monthly: m.filter(x => x.subscriptionPlan === 'monthly').length,
      annual: m.filter(x => x.subscriptionPlan === 'annual').length,
    };
  },

  checkIn(memberId, method) {
    const members = this._members();
    const member = members.find(x => x.memberId === memberId);
    if (!member) return { error: 'Member not found' };
    if (member.subscriptionStatus !== 'active') return { error: 'Subscription is not active.' };

    const today = this._today();
    const dup = this._attendance().find(x => x.memberId === member.id && new Date(x.checkInTime) >= today);
    if (dup) return { message: 'Already checked in today.' };

    const rec = { id: this._nextId(this._attendance()), memberId: member.id, checkInTime: new Date().toISOString(), checkInMethod: method, checkedInBy: 'Receptionist' };
    const att = this._attendance();
    att.push(rec);
    this._saveAttendance(att);
    return { message: 'Check-in successful' };
  },

  checkInByPhone(phone) {
    const member = this._members().find(x => x.phone === phone);
    if (!member) return { error: 'Member not found' };
    return this.checkIn(member.memberId, 'manual_phone');
  },

  getTodayAttendance() {
    const today = this._today();
    const records = this._attendance().filter(x => new Date(x.checkInTime) >= today).reverse();
    const members = this._members();
    return records.map(r => {
      const m = members.find(x => x.id === r.memberId);
      return { ...r, Member: m ? { fullName: m.fullName, memberId: m.memberId, phone: m.phone } : null };
    });
  },

  getMemberAttendance(id) {
    return this._attendance().filter(x => x.memberId === Number(id)).reverse().slice(0, 20);
  }
};

DB.init();
