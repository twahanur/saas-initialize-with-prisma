import { Request, Response } from "express";

export class ApplicationService {
  // Helper method to format uptime in a readable format
  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${secs}s`;

    return `${secs}s`;
  }

  private increaseUpTime(seconds: number): string {
    return this.formatUptime(process.uptime() + seconds);
  }

  async applicationData(req: Request, res: Response) {
    const acceptHeader = req.headers.accept || "";

    // If browser request, send HTML
    if (acceptHeader.includes("text/html")) {
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OptiluxBD CRM API</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0a0e27;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      color: #fff;
      position: relative;
      overflow-x: hidden;
    }

    body::before {
      content: "";
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: 
        radial-gradient(circle at 20% 30%, rgba(119, 198, 124, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 80% 70%, rgba(139, 92, 246, 0.3) 0%, transparent 50%),
        radial-gradient(circle at 50% 50%, rgba(59, 212, 246, 0.2) 0%, transparent 50%);
      animation: breathe 8s ease-in-out infinite;
      pointer-events: none;
    }

    @keyframes breathe {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.8; transform: scale(1.1); }
    }

    .container {
      width: 100%;
      max-width: 100vw;
      background: rgba(17, 24, 39, 0.7);
      border-radius: 24px;
      backdrop-filter: blur(40px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow: 
        0 20px 60px rgba(0, 0, 0, 0.5),
        0 0 0 1px rgba(255, 255, 255, 0.05),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
      overflow: hidden;
      animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1);
      position: relative;
      z-index: 1;
    }

    @keyframes slideUp {
      from { opacity: 0; transform: translateY(40px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .header {
      text-align: center;
      padding: 60px 40px 40px;
      background: linear-gradient(135deg, #457d58ff 0%, #303e22ff 50%, #143d18ff 100%);
      position: relative;
      overflow: hidden;
    }

    .header::before {
      content: "";
      position: absolute;
      top: -50%;
      left: -50%;
      width: 200%;
      height: 200%;
      background: 
        repeating-linear-gradient(
          45deg,
          transparent,
          transparent 10px,
          rgba(255, 255, 255, 0.03) 10px,
          rgba(255, 255, 255, 0.03) 20px
        );
      animation: slide 20s linear infinite;
    }

    @keyframes slide {
      0% { transform: translate(0, 0); }
      100% { transform: translate(50px, 50px); }
    }

    .header::after {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: radial-gradient(circle at 30% 40%, rgba(255, 255, 255, 0.1) 0%, transparent 60%);
    }

    .logo-wrapper {
      display: inline-block;
      background: rgba(255, 255, 255, 0.2);
      padding: 20px;
      border-radius: 20px;
      margin-bottom: 20px;
      backdrop-filter: blur(10px);
      border: 2px solid rgba(255, 255, 255, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      position: relative;
      z-index: 2;
      animation: float 3s ease-in-out infinite;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-10px); }
    }

    .logo-wrapper span {
      font-size: 3rem;
      display: block;
    }

    .header h1 {
      font-size: 2.75rem;
      font-weight: 800;
      margin-bottom: 12px;
      position: relative;
      z-index: 2;
      letter-spacing: -0.5px;
      text-shadow: 0 2px 20px rgba(0, 0, 0, 0.3);
    }

    .header p {
      font-size: 1.15rem;
      opacity: 0.95;
      position: relative;
      z-index: 2;
      font-weight: 400;
      letter-spacing: 0.3px;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(16, 185, 129, 0.2);
      color: #33ffbbff;
      padding: 10px 20px;
      border-radius: 30px;
      font-weight: 600;
      margin-top: 20px;
      border: 2px solid #182420ff;
      box-shadow: 
        0 0 20px rgba(16, 185, 129, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);
      position: relative;
      z-index: 2;
      font-size: 0.9rem;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }

    .status-badge::before {
      content: "";
      width: 8px;
      height: 8px;
      background: #10b981;
      border-radius: 50%;
      box-shadow: 0 0 10px #10b981;
      animation: pulse 2s ease-in-out infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.6; transform: scale(0.8); }
    }

    .content {
      padding: 50px 40px;
    }

    .section-title {
      text-align: center;
      font-size: 1.3rem;
      font-weight: 700;
      margin-bottom: 30px;
      color: #e2e8f0;
      letter-spacing: -0.3px;
    }

    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 20px;
    }

    .stat-box {
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%);
      padding: 28px 24px;
      border-radius: 16px;
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      border: 1px solid rgba(139, 92, 246, 0.2);
      position: relative;
      overflow: hidden;
      cursor: pointer;
    }

    .stat-box::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, #667eea, #764ba2, #f093fb);
      transform: translateX(-100%);
      transition: transform 0.4s ease;
    }

    .stat-box:hover::before {
      transform: translateX(0);
    }

    .stat-box:hover {
      transform: translateY(-8px) scale(1.02);
      box-shadow: 
        0 20px 40px rgba(139, 92, 246, 0.3),
        0 0 0 1px rgba(139, 92, 246, 0.4);
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%);
      border-color: rgba(139, 92, 246, 0.4);
    }

    .stat-icon {
      font-size: 2rem;
      margin-bottom: 12px;
      display: block;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
    }

    .stat-value {
      font-size: 2rem;
      font-weight: 800;
      color: #fff;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }

    .stat-label {
      font-size: 0.8rem;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      font-weight: 600;
    }

    .features {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-top: 40px;
    }

    .feature-card {
      background: rgba(30, 41, 59, 0.6);
      padding: 24px;
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.05);
      transition: all 0.3s ease;
    }

    .feature-card:hover {
      background: rgba(30, 41, 59, 0.8);
      border-color: rgba(139, 92, 246, 0.3);
      transform: translateY(-4px);
    }

    .feature-icon {
      font-size: 2.2rem;
      margin-bottom: 12px;
      display: block;
    }

    .feature-title {
      font-size: 1.1rem;
      font-weight: 600;
      margin-bottom: 8px;
      color: #e2e8f0;
    }

    .feature-desc {
      font-size: 0.9rem;
      color: #94a3b8;
      line-height: 1.6;
    }

    .footer {
      background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.8) 100%);
      color: #94a3b8;
      padding: 35px 30px;
      text-align: center;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      position: relative;
    }

    .footer-links {
      display: flex;
      justify-content: center;
      gap: 24px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }

    .footer-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #a5b4fc;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.95rem;
      padding: 8px 16px;
      border-radius: 8px;
      transition: all 0.3s ease;
      border: 1px solid transparent;
    }

    .footer-link:hover {
      color: #fff;
      background: rgba(139, 92, 246, 0.1);
      border-color: rgba(139, 92, 246, 0.3);
      transform: translateY(-2px);
    }

    .tech-stack {
      display: flex;
      justify-content: center;
      gap: 12px;
      margin: 20px 0;
      flex-wrap: wrap;
    }

    .tech-badge {
      display: inline-block;
      background: rgba(99, 102, 241, 0.1);
      color: #a5b4fc;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
      border: 1px solid rgba(99, 102, 241, 0.2);
      transition: all 0.3s ease;
    }

    .tech-badge:hover {
      background: rgba(99, 102, 241, 0.2);
      border-color: rgba(99, 102, 241, 0.4);
      transform: scale(1.05);
    }

    .copyright {
      margin-top: 20px;
      font-size: 0.85rem;
      color: #64748b;
    }

    @media (max-width: 768px) {
      .header h1 { font-size: 2rem; }
      .header { padding: 40px 24px 30px; }
      .content { padding: 35px 24px; }
      .stats { grid-template-columns: repeat(2, 1fr); }
      .features { grid-template-columns: 1fr; }
      .logo-wrapper span { font-size: 2.5rem; }
    }

    @media (max-width: 500px) {
      .stats { grid-template-columns: 1fr; }
      .footer-links { flex-direction: column; gap: 12px; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo-wrapper">
        <span>🏢</span>
      </div>
      <h1>OptiluxBD CRM API</h1>
      <p>Enterprise Customer Relationship Management System</p>
      <div class="status-badge">
        System Online
      </div>
    </div>

    <div class="content">
      <div class="section-title">System Status</div>
      <div class="stats">
        <div class="stat-box">
          <span class="stat-icon">📦</span>
          <div class="stat-value" id="version">v1.0.0</div>
          <div class="stat-label">Version</div>
        </div>
        <div class="stat-box">
          <span class="stat-icon">🌍</span>
          <div class="stat-value" id="environment">${process.env.NODE_ENV || "development"}</div>
          <div class="stat-label">Environment</div>
        </div>
        <div class="stat-box">
          <span class="stat-icon">⏱️</span>
          <div class="stat-value" id="uptime">${this.formatUptime(process.uptime())}</div>
          <div class="stat-label">Uptime</div>
        </div>
        <div class="stat-box">
          <span class="stat-icon">⚡</span>
          <div class="stat-value" id="runtime">${process.version}</div>
          <div class="stat-label">Runtime</div>
        </div>
      </div>

      <div class="features">
        <div class="feature-card">
          <span class="feature-icon">🔒</span>
          <div class="feature-title">Secure & Reliable</div>
          <div class="feature-desc">Enterprise-grade security with encrypted data transmission and storage</div>
        </div>
        <div class="feature-card">
          <span class="feature-icon">⚡</span>
          <div class="feature-title">High Performance</div>
          <div class="feature-desc">Optimized APIs with fast response times and efficient data handling</div>
        </div>
        <div class="feature-card">
          <span class="feature-icon">🔄</span>
          <div class="feature-title">Real-time Updates</div>
          <div class="feature-desc">Live data synchronization across all connected clients and services</div>
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="tech-stack">
        <span class="tech-badge">Express</span>
        <span class="tech-badge">Prisma ORM</span>
        <span class="tech-badge">TypeScript</span>
        <span class="tech-badge">MySQL</span>
      </div>
      
      <div class="footer-links">
        <a href="https://github.com/Rokon-Khan/optiluxbd-crm-backend-prisma" target="_blank" class="footer-link">
          📦 Repository
        </a>
        <a href="https://github.com/Rokon-Khan/optiluxbd-crm-backend-prisma/issues" target="_blank" class="footer-link">
          🐛 Report Issue
        </a>
        <a href="https://www.notion.so/29d181801cab808b8121c52e3648d43c?v=29d181801cab8081909e000c02b42ecd" class="footer-link">
          📖 Documentation
        </a>
      </div>
      
      <div class="copyright">
        © ${new Date().getFullYear()} OptiluxBD. All rights reserved.
      </div>
    </div>
  </div>

  <script>
    // Real-time uptime counter - like a digital clock
    let currentUptimeSeconds = ${Math.floor(process.uptime())};
    
    console.log('Initial uptime:', currentUptimeSeconds, 'seconds');
    
    function formatUptime(seconds) {
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);

      // Format with leading zeros for clock-like appearance
      const pad = (num) => String(num).padStart(2, '0');

      if (days > 0) return days + 'd ' + pad(hours) + ':' + pad(minutes) + ':' + pad(secs);
      if (hours > 0) return pad(hours) + ':' + pad(minutes) + ':' + pad(secs);
      if (minutes > 0) return pad(minutes) + ':' + pad(secs);
      return secs + 's';
    }

    function increaseUpTime() {
      // Increment uptime by 1 second
      currentUptimeSeconds++;
      console.log('Uptime increased to:', currentUptimeSeconds, 'seconds');
      
      const uptimeElement = document.getElementById('uptime');
      if (uptimeElement) {
        const formattedTime = formatUptime(currentUptimeSeconds);
        uptimeElement.textContent = formattedTime;
        console.log('Display updated to:', formattedTime);
        
        // Add flash effect on update
        uptimeElement.style.transition = 'color 0.3s ease';
        uptimeElement.style.color = '#a5b4fc';
        setTimeout(() => {
          uptimeElement.style.color = '#fff';
        }, 300);
      } else {
        console.error('Uptime element not found!');
      }
    }

    // Initial display
    const initialElement = document.getElementById('uptime');
    if (initialElement) {
      initialElement.textContent = formatUptime(currentUptimeSeconds);
      console.log('Initial display set to:', formatUptime(currentUptimeSeconds));
    }

    // Update uptime every second (like a digital clock)
    console.log('Starting uptime timer...');
    const uptimeInterval = setInterval(increaseUpTime, 1000);
    console.log('Timer started with interval ID:', uptimeInterval);

    // Interactive stat boxes
    const stats = document.querySelectorAll('.stat-box');
    stats.forEach(stat => {
      stat.addEventListener('click', function() {
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
          this.style.transform = '';
        }, 200);
      });
    });

    // Add smooth number transitions
    const statValues = document.querySelectorAll('.stat-value');
    statValues.forEach(value => {
      value.style.transition = 'all 0.3s ease';
    });

    // Verify timer is running after 5 seconds
    setTimeout(() => {
      console.log('After 5 seconds, uptime should be:', currentUptimeSeconds, '(started at ${Math.floor(process.uptime())})');
    }, 5000);
  </script>
</body>
</html>`;

      res.status(200).send(html);
    } else {
      // JSON response for API clients
      res.status(200).json({
        success: true,
        api: {
          name: "OptiluxBD CRM API",
          version: "v1.0.0",
          status: "online",
          environment: process.env.NODE_ENV || "development",
          uptime: `${Math.floor(process.uptime())}s`,
        },
        timestamp: new Date().toISOString(),
      });
    }
  }
}
