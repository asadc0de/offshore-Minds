import React from 'react';
import {
  Sparkles, Shield, Cpu, TrendingUp, CheckCircle, Layers, Users,
  Briefcase, DollarSign, BarChart2, Zap, Globe, Clock, Award,
  FileText, Activity, Target, Search, Compass, Building, Building2,
  Database, Lock, Settings, Rocket, Heart, ArrowRight, MessageSquare,
  HelpCircle, Star, Phone, Mail, MapPin, ChevronRight, Check,
  ExternalLink, Play, Lightbulb, Code, BookOpen, Minus, Image,
  Type, LayoutGrid, Calendar, Quote, Megaphone, MoveVertical,
  Columns2, MousePointerClick
} from 'lucide-react';

export const ICON_MAP = {
  Sparkles, Shield, Cpu, TrendingUp, CheckCircle, Layers, Users,
  Briefcase, DollarSign, BarChart2, Zap, Globe, Clock, Award,
  FileText, Activity, Target, Search, Compass, Building, Building2,
  Database, Lock, Settings, Rocket, Heart, ArrowRight, MessageSquare,
  HelpCircle, Star, Phone, Mail, MapPin, ChevronRight, Check,
  ExternalLink, Play, Lightbulb, Code, BookOpen, Minus, Image,
  Type, LayoutGrid, Calendar, Quote, Megaphone, MoveVertical,
  Columns2, MousePointerClick
};

export const POPULAR_ICONS = [
  'Sparkles', 'Shield', 'Cpu', 'TrendingUp', 'CheckCircle', 'Layers',
  'Users', 'Briefcase', 'DollarSign', 'BarChart2', 'Zap', 'Globe',
  'Clock', 'Award', 'Target', 'Rocket', 'Building2', 'Lightbulb'
];

export const renderIcon = (name, className = "w-5 h-5", defaultIcon = 'Sparkles') => {
  const IconComponent = ICON_MAP[name] || ICON_MAP[defaultIcon] || Sparkles;
  return <IconComponent className={className} />;
};

export const renderIconAsset = (item = {}, className = '', defaultIcon = 'Sparkles') => {
  const size = Math.min(64, Math.max(12, Number(item.iconSize) || 24));
  const color = item.iconColor || 'currentColor';
  const uploadedUrl = item.iconUrl || '';

  if (uploadedUrl) {
    const isSvg = uploadedUrl.toLowerCase().includes('.svg') || uploadedUrl.startsWith('data:image/svg+xml');
    if (isSvg) {
      return (
        <span
          role="img"
          aria-label="Uploaded icon"
          className={`inline-block shrink-0 ${className}`}
          style={{
            width: size,
            height: size,
            backgroundColor: color,
            WebkitMaskImage: `url("${uploadedUrl}")`,
            maskImage: `url("${uploadedUrl}")`,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskSize: 'contain',
            maskSize: 'contain'
          }}
        />
      );
    }

    return (
      <img
        src={uploadedUrl}
        alt=""
        className={`block shrink-0 object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const IconComponent = ICON_MAP[item.icon] || ICON_MAP[defaultIcon] || Sparkles;
  return (
    <IconComponent
      className={`shrink-0 ${className}`}
      style={{ width: size, height: size, color }}
    />
  );
};
