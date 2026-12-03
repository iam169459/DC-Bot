import { VoiceConnection, VoiceConnectionStatus, joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, NoSubscriberBehavior, StreamType, AudioPlayer, entersState } from '@discordjs/voice';
import ytdl from 'ytdl-core';
import { Guild, TextChannel, VoiceChannel } from 'discord.js';
import { logger } from '../../utils/logger';
import { execFileSync } from 'node:child_process';
import { Readable } from 'node:stream';

export interface Song {
  title: string;
  url: string;
  requestedBy: string;
  duration?: string;
}

interface GuildMusicState {
  connection: VoiceConnection | null;
  player: AudioPlayer | null;
  queue: Song[];
  current: Song | null;
  textChannel: TextChannel | null;
  voiceChannel: VoiceChannel | null;
}

class MusicPlayer {
  private states = new Map<string, GuildMusicState>();

  private getState(guildId: string): GuildMusicState {
    if (!this.states.has(guildId)) {
      this.states.set(guildId, {
        connection: null,
        player: null,
        queue: [],
        current: null,
        textChannel: null,
        voiceChannel: null,
      });
    }
    return this.states.get(guildId)!;
  }

  private cleanup(guildId: string): void {
    const state = this.getState(guildId);
    if (state.connection) {
      try { state.connection.destroy(); } catch (err) {
        logger.debug(`Error destroying connection: ${err}`);
      }
    }
    if (state.player) {
      try { state.player.stop(); } catch (err) {
        logger.debug(`Error stopping player: ${err}`);
      }
    }
    this.states.delete(guildId);
  }

  async join(guild: Guild, voiceChannel: VoiceChannel, textChannel: TextChannel): Promise<void> {
    const state = this.getState(guild.id);

    if (state.connection && state.connection.state.status !== VoiceConnectionStatus.Destroyed) {
      state.connection.destroy();
    }
    state.textChannel = textChannel;

    const connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
      selfDeaf: false,
      selfMute: false,
    });

    state.connection = connection;

    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 10000);
    } catch {
      connection.destroy();
      throw new Error('Failed to connect to voice channel');
    }

    logger.info(`Joined voice channel ${voiceChannel.name} in guild ${guild.id}`);
  }

  async play(guildId: string): Promise<void> {
    const state = this.getState(guildId);

    if (!state.connection || state.connection.state.status !== VoiceConnectionStatus.Ready) {
      state.textChannel?.send('❌ Not connected to a voice channel.');
      return;
    }

    if (state.queue.length === 0) {
      state.current = null;
      state.textChannel?.send('🎵 Queue is empty!');
      return;
    }

    const song = state.queue.shift()!;
    state.current = song;

    try {
      const stream = ytdl(song.url, { filter: 'audioonly', quality: 'highestaudio' });
      const resource = createAudioResource(stream, {
        inputType: StreamType.Arbitrary,
        inlineVolume: true,
      });

      if (!state.player) {
        state.player = createAudioPlayer({
          behaviors: {
            noSubscriber: NoSubscriberBehavior.Pause,
          },
        });
        state.connection.subscribe(state.player);
      }

      state.player.play(resource);

      state.player.on(AudioPlayerStatus.Idle, () => {
        this.play(guildId);
      });

      state.player.on('error', (err) => {
        logger.error(`Player error for guild ${guildId}:`, err);
        state.textChannel?.send(`❌ Player error: ${err.message}`);
        this.play(guildId);
      });

      state.textChannel?.send(
        `🎵 Now playing: **${song.title}**\nRequested by: <@${song.requestedBy}>`,
      );
    } catch (err) {
      logger.error(`Error playing song for guild ${guildId}:`, err);
      state.textChannel?.send(`❌ Error playing song: ${err instanceof Error ? err.message : String(err)}`);
      this.play(guildId);
    }
  }

  async addSong(guildId: string, song: Song): Promise<void> {
    const state = this.getState(guildId);
    state.queue.push(song);

    if (!state.current && state.queue.length === 1) {
      await this.play(guildId);
    } else {
      state.textChannel?.send(`🎵 Added to queue: **${song.title}**`);
    }
  }

  async skip(guildId: string): Promise<void> {
    const state = this.getState(guildId);
    if (state.player) {
      state.player.stop();
    }
    await this.play(guildId);
  }

  async stop(guildId: string): Promise<void> {
    const state = this.getState(guildId);
    state.queue = [];
    state.current = null;
    if (state.player) {
      state.player.stop();
    }
    if (state.connection) {
      state.connection.destroy();
    }
    state.textChannel?.send('⏹️ Stopped playback and left voice channel.');
    this.cleanup(guildId);
  }

  async pause(guildId: string): Promise<void> {
    const state = this.getState(guildId);
    if (state.player && state.player.state.status === AudioPlayerStatus.Playing) {
      state.player.pause();
      state.textChannel?.send('⏸️ Paused playback.');
    } else {
      state.textChannel?.send('❌ Nothing is playing.');
    }
  }

  async resume(guildId: string): Promise<void> {
    const state = this.getState(guildId);
    if (state.player && state.player.state.status === AudioPlayerStatus.Paused) {
      state.player.unpause();
      state.textChannel?.send('▶️ Resumed playback.');
    } else {
      state.textChannel?.send('❌ Nothing is paused.');
    }
  }

  getQueue(guildId: string): { current: Song | null; queue: Song[] } {
    const state = this.getState(guildId);
    return { current: state.current, queue: state.queue };
  }

  isConnected(guildId: string): boolean {
    const state = this.getState(guildId);
    return state.connection?.state.status === VoiceConnectionStatus.Ready;
  }

  isPlaying(guildId: string): boolean {
    const state = this.getState(guildId);
    return state.player?.state.status === AudioPlayerStatus.Playing;
  }

  /**
   * Speak text in the voice channel using espeak-ng TTS.
   */
  async speak(guildId: string, text: string): Promise<void> {
    const state = this.getState(guildId);

    if (!state.connection || state.connection.state.status !== VoiceConnectionStatus.Ready) {
      throw new Error('Not connected to a voice channel.');
    }

    // Generate TTS audio with espeak-ng (female English voice, cute pitch)
    let wavBuffer: Buffer;
    try {
      wavBuffer = execFileSync('espeak-ng', [
        '-v', 'en-us+f3',   // female English voice
        '-s', '150',        // speaking speed
        '-p', '50',         // pitch (cute/higher)
        '-a', '100',        // amplitude
        '-w', 'stdout',     // write to stdout
        text,
      ], { maxBuffer: 1024 * 1024 * 5 });
    } catch (err) {
      logger.error(`espeak-ng failed for guild ${guildId}:`, err);
      throw new Error('TTS generation failed.');
    }

    const resource = createAudioResource(Readable.from(wavBuffer.subarray(44)), {
      inputType: StreamType.Raw,
      inlineVolume: true,
    });

    if (!state.player) {
      state.player = createAudioPlayer({
        behaviors: {
          noSubscriber: NoSubscriberBehavior.Pause,
        },
      });
      state.connection.subscribe(state.player);
    }

    state.player.play(resource);

    return new Promise((resolve, reject) => {
      state.player!.on(AudioPlayerStatus.Idle, () => resolve());
      state.player!.on('error', (err) => reject(err));
    });
  }
}

export const musicPlayer = new MusicPlayer();
