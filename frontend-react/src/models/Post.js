// Post Model
export class Post {
  constructor(data) {
    this.id = data._id || data.id;
    
    // Handle companyId - could be an object or string
    if (data.companyId) {
      this.companyId = typeof data.companyId === 'object' 
        ? data.companyId._id 
        : data.companyId;
    } else {
      this.companyId = '';
    }
    
    this.companyName = data.companyName || '';
    this.imageUrl = data.imageUrl || '';
    this.description = data.description || '';
    this.likes = Array.isArray(data.likes) ? data.likes : [];
    this.ideas = Array.isArray(data.ideas) ? data.ideas : [];
    this.winners = data.winners || null; // Include winners data
    this.createdAt = data.createdAt ? new Date(data.createdAt) : new Date();
  }

  static fromJson(json) {
    return new Post(json);
  }

  toJson() {
    return {
      _id: this.id,
      companyId: this.companyId,
      companyName: this.companyName,
      imageUrl: this.imageUrl,
      description: this.description,
      likes: this.likes,
      ideas: this.ideas,
      winners: this.winners, // Include winners in JSON output
      createdAt: this.createdAt.toISOString()
    };
  }
}
