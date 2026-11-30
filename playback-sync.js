/* StevsMedia Connect — Cross-platform Playback Sync Layer
 * Ready for WebSocket / Supabase Realtime / Firebase + local BroadcastChannel & mock devices.
 */
(function initStevsMediaPlaybackSync() {
  class BroadcastChannelTransport {
    constructor(channelName, onMessage) {
      this.channel = ('BroadcastChannel' in window) ? new BroadcastChannel(channelName) : null;
      if (this.channel) {
        this.channel.addEventListener('message', event => onMessage(event.data));
      }
    }
    send(payload) {
      this.channel?.postMessage(payload);
    }
    close() {
      this.channel?.close();
    }
  }

  class PlaybackSyncService extends EventTarget {
    constructor() {
      super();
      const storedId = sessionStorage.getItem('stevsmedia-device-id');
      this.deviceId = storedId || (crypto.randomUUID ? crypto.randomUUID() : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      sessionStorage.setItem('stevsmedia-device-id', this.deviceId);

      this.activeDeviceId = this.deviceId;
      this.peers = new Map();
      this.transports = [];
      this.stateGetter = () => ({
        currentTrack: null,
        positionSec: 0,
        isPlaying: false,
        queue: [],
        volume: 0.8,
        activeDeviceId: this.activeDeviceId
      });

      this.mockDevices = [
        {
          id: 'mock-web-player',
          label: 'Веб-плеер · Safari',
          kind: 'web',
          subtitle: 'StevsMedia Web · Готов к подключению',
          isMock: true,
          positionSec: 0,
          isPlaying: false,
          currentTrack: null
        },
        {
          id: 'mock-iphone',
          label: 'iPhone',
          kind: 'mobile',
          subtitle: 'StevsMedia iOS · В одной сети',
          isMock: true,
          positionSec: 0,
          isPlaying: false,
          currentTrack: null
        }
      ];

      this.virtualRemoteTimer = null;
      this.virtualLastTick = 0;

      this.connectTransport(
        new BroadcastChannelTransport('stevsmedia-connect-v2', msg => this.receive(msg))
      );

      this.heartbeatTimer = setInterval(() => {
        this.pruneStalePeers();
        this.publish({
          type: 'hello',
          deviceId: this.deviceId,
          label: this.label,
          kind: this.kind,
          ...this.getSnapshot()
        });
      }, 4000);

      queueMicrotask(() => {
        this.publish({
          type: 'hello',
          deviceId: this.deviceId,
          label: this.label,
          kind: this.kind
        });
      });
    }

    get isDesktop() {
      return Boolean(window.stevsmediaDesktop);
    }

    get kind() {
      return this.isDesktop ? 'mac' : 'web';
    }

    get label() {
      return this.isDesktop ? 'Этот MacBook' : 'Этот MacBook · Веб-плеер';
    }

    setStateProvider(fn) {
      if (typeof fn === 'function') this.stateGetter = fn;
    }

    connectTransport(transport) {
      if (transport && typeof transport.send === 'function') {
        this.transports.push(transport);
      }
      return () => {
        this.transports = this.transports.filter(item => item !== transport);
        transport?.close?.();
      };
    }

    getSnapshot() {
      const base = this.stateGetter() || {};
      const activeMock = this.mockDevices.find(d => d.id === this.activeDeviceId);
      if (activeMock) {
        return {
          currentTrack: activeMock.currentTrack ?? base.currentTrack ?? null,
          positionSec: Number.isFinite(activeMock.positionSec) ? activeMock.positionSec : (Number(base.positionSec) || 0),
          isPlaying: Boolean(activeMock.isPlaying),
          queue: Array.isArray(base.queue) ? [...base.queue] : [],
          volume: Number.isFinite(Number(base.volume)) ? Number(base.volume) : 0.8,
          activeDeviceId: this.activeDeviceId
        };
      }
      return {
        currentTrack: base.currentTrack ?? null,
        positionSec: Number(base.positionSec) || 0,
        isPlaying: Boolean(base.isPlaying),
        queue: Array.isArray(base.queue) ? [...base.queue] : [],
        volume: Number.isFinite(Number(base.volume)) ? Number(base.volume) : 0.8,
        activeDeviceId: this.activeDeviceId
      };
    }

    publish(payload) {
      const message = {
        ...payload,
        senderId: this.deviceId,
        sentAt: Date.now()
      };
      for (const transport of this.transports) {
        try {
          transport.send(message);
        } catch {}
      }
    }

    syncState(force = false) {
      const now = Date.now();
      if (!force && now - (this._lastSyncAt || 0) < 750) return;
      this._lastSyncAt = now;
      const snap = this.getSnapshot();
      this.publish({
        type: 'state',
        deviceId: this.deviceId,
        label: this.label,
        kind: this.kind,
        ...snap
      });
      this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
    }

    pruneStalePeers() {
      const cutoff = Date.now() - 14000;
      let changed = false;
      for (const [id, peer] of this.peers.entries()) {
        if (peer.lastSeen < cutoff) {
          this.peers.delete(id);
          if (this.activeDeviceId === id) this.activeDeviceId = this.deviceId;
          changed = true;
        }
      }
      if (changed) {
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
      }
    }

    getDevices() {
      this.pruneStalePeers();
      const snap = this.getSnapshot();
      const localDevice = {
        id: this.deviceId,
        label: this.isDesktop ? 'Этот MacBook' : 'Веб-плеер (эта вкладка)',
        kind: this.kind,
        isLocal: true,
        isActive: this.activeDeviceId === this.deviceId,
        isPlaying: this.activeDeviceId === this.deviceId && snap.isPlaying,
        positionSec: snap.positionSec,
        currentTrack: snap.currentTrack,
        subtitle: this.activeDeviceId === this.deviceId
          ? (snap.isPlaying ? 'Сейчас играет на этом устройстве' : 'Активное устройство')
          : 'Доступно для переключения'
      };

      const livePeers = [...this.peers.entries()].map(([id, peer]) => ({
        id,
        label: peer.label || (peer.kind === 'mac' ? 'MacBook · StevsMedia' : 'Веб-плеер'),
        kind: peer.kind || 'web',
        isLocal: false,
        isMock: false,
        isActive: this.activeDeviceId === id,
        isPlaying: Boolean(peer.isPlaying),
        positionSec: Number(peer.positionSec) || 0,
        currentTrack: peer.currentTrack || null,
        subtitle: this.activeDeviceId === id || peer.isPlaying
          ? 'Сейчас играет · открытое окно'
          : 'Открытое окно · готово к передаче'
      }));

      const hasLiveWebPeer = livePeers.some(p => p.kind === 'web');
      const mocks = this.mockDevices
        .filter(mock => {
          if (mock.kind === 'web' && (!this.isDesktop || hasLiveWebPeer)) {
            return this.isDesktop && !hasLiveWebPeer;
          }
          if (mock.kind === 'web' && !this.isDesktop && !hasLiveWebPeer) {
            mock.label = 'MacBook Pro · StevsMedia';
            mock.subtitle = 'Десктопное приложение · StevsMedia Connect';
          } else if (mock.kind === 'web') {
            mock.label = 'Веб-плеер';
            mock.subtitle = 'Браузер · StevsMedia Connect';
          }
          return true;
        })
        .map(mock => ({
          ...mock,
          isLocal: false,
          isActive: this.activeDeviceId === mock.id,
          subtitle: this.activeDeviceId === mock.id
            ? (mock.isPlaying ? 'Сейчас играет через Connect' : 'Подключено через Connect')
            : mock.subtitle
        }));

      return [localDevice, ...livePeers, ...mocks];
    }

    stopVirtualTicker() {
      if (this.virtualRemoteTimer) {
        clearInterval(this.virtualRemoteTimer);
        this.virtualRemoteTimer = null;
      }
    }

    startVirtualTicker(mockDevice, trackDurationProvider) {
      this.stopVirtualTicker();
      this.virtualLastTick = performance.now();
      this.virtualRemoteTimer = setInterval(() => {
        if (this.activeDeviceId !== mockDevice.id || !mockDevice.isPlaying) return;
        const now = performance.now();
        const delta = (now - this.virtualLastTick) / 1000;
        this.virtualLastTick = now;
        const maxDur = trackDurationProvider?.(mockDevice.currentTrack) || 180;
        mockDevice.positionSec = (mockDevice.positionSec + delta) % Math.max(1, maxDur);
        this.dispatchEvent(new CustomEvent('virtual-tick', {
          detail: {
            deviceId: mockDevice.id,
            label: mockDevice.label,
            currentTrack: mockDevice.currentTrack,
            positionSec: mockDevice.positionSec,
            isPlaying: mockDevice.isPlaying
          }
        }));
      }, 500);
    }

    transferTo(targetDeviceId, payload, trackDurationProvider) {
      const currentSnap = {
        ...this.getSnapshot(),
        ...(payload || {})
      };

      if (targetDeviceId === this.deviceId) {
        const prevMock = this.mockDevices.find(d => d.id === this.activeDeviceId);
        const resumeState = prevMock
          ? {
              currentTrack: prevMock.currentTrack || currentSnap.currentTrack,
              positionSec: Number.isFinite(prevMock.positionSec) ? prevMock.positionSec : currentSnap.positionSec,
              isPlaying: prevMock.isPlaying,
              queue: currentSnap.queue,
              volume: currentSnap.volume
            }
          : currentSnap;
        if (prevMock) prevMock.isPlaying = false;
        this.stopVirtualTicker();
        this.activeDeviceId = this.deviceId;
        this.publish({ type: 'claim-active', deviceId: this.deviceId });
        this.dispatchEvent(new CustomEvent('handoff-local', { detail: resumeState }));
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      const mock = this.mockDevices.find(d => d.id === targetDeviceId);
      if (mock) {
        for (const item of this.mockDevices) item.isPlaying = false;
        mock.currentTrack = currentSnap.currentTrack;
        mock.positionSec = Number(currentSnap.positionSec) || 0;
        mock.isPlaying = Boolean(currentSnap.isPlaying);
        this.activeDeviceId = mock.id;
        if (mock.isPlaying && mock.currentTrack) {
          this.startVirtualTicker(mock, trackDurationProvider);
        } else {
          this.stopVirtualTicker();
        }
        this.dispatchEvent(new CustomEvent('handoff-virtual', {
          detail: {
            deviceId: mock.id,
            label: mock.label,
            ...currentSnap
          }
        }));
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (this.peers.has(targetDeviceId)) {
        this.stopVirtualTicker();
        for (const item of this.mockDevices) item.isPlaying = false;
        this.publish({
          type: 'handoff',
          targetDeviceId,
          ...currentSnap
        });
        this.dispatchEvent(new CustomEvent('handoff-pending', { detail: { targetDeviceId } }));
      }
    }

    receive(message) {
      if (!message || message.senderId === this.deviceId) return;

      if (message.type === 'hello') {
        this.peers.set(message.senderId, {
          label: message.label,
          kind: message.kind || 'web',
          lastSeen: Date.now(),
          currentTrack: message.currentTrack || null,
          positionSec: Number(message.positionSec) || 0,
          isPlaying: Boolean(message.isPlaying)
        });
        this.publish({
          type: 'hello-ack',
          to: message.senderId,
          deviceId: this.deviceId,
          label: this.label,
          kind: this.kind,
          ...this.getSnapshot()
        });
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (message.type === 'hello-ack' && message.to === this.deviceId) {
        this.peers.set(message.senderId, {
          label: message.label,
          kind: message.kind || 'web',
          lastSeen: Date.now(),
          currentTrack: message.currentTrack || null,
          positionSec: Number(message.positionSec) || 0,
          isPlaying: Boolean(message.isPlaying)
        });
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (message.type === 'state') {
        this.peers.set(message.senderId, {
          label: message.label,
          kind: message.kind || 'web',
          lastSeen: Date.now(),
          currentTrack: message.currentTrack || null,
          positionSec: Number(message.positionSec) || 0,
          isPlaying: Boolean(message.isPlaying)
        });
        if (message.isPlaying && message.activeDeviceId === message.senderId) {
          this.activeDeviceId = message.senderId;
        }
        this.dispatchEvent(new CustomEvent('remote-state', { detail: message }));
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (message.type === 'claim-active') {
        this.stopVirtualTicker();
        this.activeDeviceId = message.deviceId;
        this.dispatchEvent(new CustomEvent('remote-claimed', { detail: message }));
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (message.type === 'handoff' && message.targetDeviceId === this.deviceId) {
        this.stopVirtualTicker();
        for (const item of this.mockDevices) item.isPlaying = false;
        this.activeDeviceId = this.deviceId;
        this.dispatchEvent(new CustomEvent('handoff-incoming', {
          detail: {
            fromDeviceId: message.senderId,
            currentTrack: message.currentTrack,
            positionSec: Number(message.positionSec) || 0,
            isPlaying: Boolean(message.isPlaying),
            queue: Array.isArray(message.queue) ? message.queue : [],
            volume: Number.isFinite(Number(message.volume)) ? Number(message.volume) : 0.8
          }
        }));
        return;
      }

      if (message.type === 'handoff-ack' && message.to === this.deviceId) {
        this.activeDeviceId = message.deviceId;
        this.dispatchEvent(new CustomEvent('handoff-confirmed', { detail: message }));
        this.dispatchEvent(new CustomEvent('devices-updated', { detail: this.getDevices() }));
        return;
      }

      if (message.type === 'handoff-failed' && message.to === this.deviceId) {
        this.dispatchEvent(new CustomEvent('handoff-failed', { detail: message }));
        return;
      }

      if (message.type === 'qr-auth-approve') {
        this.dispatchEvent(new CustomEvent('qr-auth-approve', { detail: message }));
      }
    }
  }

  window.PlaybackSyncService = PlaybackSyncService;
  window.playbackSyncService = new PlaybackSyncService();
})();
