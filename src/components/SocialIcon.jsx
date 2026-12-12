import { Github, Globe, Instagram, Linkedin, Mail } from 'lucide-react';

export function SocialIcon({ id, size = 18 }) {
  switch (id) {
    case 'github':
      return <Github size={size} aria-hidden="true" />;
    case 'linkedin':
      return <Linkedin size={size} aria-hidden="true" />;
    case 'instagram':
      return <Instagram size={size} aria-hidden="true" />;
    case 'email':
      return <Mail size={size} aria-hidden="true" />;
    default:
      return <Globe size={size} aria-hidden="true" />;
  }
}
