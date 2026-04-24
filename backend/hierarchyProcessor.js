

class  HierarchyProcessor {
    constructor() {
        // ===== IMPORTANT: REPLACE WITH YOUR ACTUAL DETAILS =====
        this.studentInfo = {
            identifier: "BollamArunkumar_09022006",     // Change this: fullname_ddmmyyyy
            emailAddress: "ab7055@srmist.edu.in",  // Change this: your college email
            rollNumber: "RA2311050010022"            // Change this: your roll number
        };
        // ======================================================
        
        // Processing stores
        this.processedRelations = [];
        this.rejectedInputs = [];
        this.duplicateRelations = [];
        this.uniqueRelationMap = new Set();
        
        // Relationship tracking
        this.parentLookup = new Map();      // child -> parent
        this.childrenLookup = new Map();    // parent -> [children]
        this.allNodes = new Set();
    }

    /**
     * Reset all internal stores before processing new request
     */
    resetStores() {
        this.processedRelations = [];
        this.rejectedInputs = [];
        this.duplicateRelations = [];
        this.uniqueRelationMap.clear();
        this.parentLookup.clear();
        this.childrenLookup.clear();
        this.allNodes.clear();
    }

    /**
     * Validate and extract relationship from a string
     * @param {string} rawInput - Raw relationship string
     * @returns {object|null} - Parsed relationship or null if invalid
     */
    extractRelationship(rawInput) {
        // Trim whitespace first
        const cleaned = rawInput.trim();
        
        // Check if empty
        if (cleaned.length === 0) {
            return null;
        }
        
        // Method 1: Using regex pattern
        const relationPattern = /^([A-Z])->([A-Z])$/;
        const matches = cleaned.match(relationPattern);
        
        if (!matches) {
            return null;
        }
        
        const source = matches[1];
        const target = matches[2];
        
        // Self-loop check
        if (source === target) {
            return null;
        }
        
        return {
            parent: source,
            child: target,
            original: rawInput
        };
    }

    /**
     * Process and categorize all input entries
     * @param {Array} inputData - Array of relationship strings
     */
    categorizeEntries(inputData) {
        for (const entry of inputData) {
            const relationship = this.extractRelationship(entry);
            
            if (!relationship) {
                this.rejectedInputs.push(entry);
                continue;
            }
            
            const relationKey = `${relationship.parent}->${relationship.child}`;
            
            if (this.uniqueRelationMap.has(relationKey)) {
                // Only add to duplicates once
                if (!this.duplicateRelations.includes(relationKey)) {
                    this.duplicateRelations.push(relationKey);
                }
            } else {
                this.uniqueRelationMap.add(relationKey);
                this.processedRelations.push(relationship);
                
                // Track nodes
                this.allNodes.add(relationship.parent);
                this.allNodes.add(relationship.child);
            }
        }
    }

    /**
     * Build relationship maps from valid edges
     * Handles multi-parent conflict by keeping first parent only
     */
    buildRelationshipMaps() {
        for (const relation of this.processedRelations) {
            const { parent, child } = relation;
            
            // Multi-parent check - only set parent if child doesn't have one yet
            if (!this.parentLookup.has(child)) {
                this.parentLookup.set(child, parent);
            }
            
            // Build children adjacency
            if (!this.childrenLookup.has(parent)) {
                this.childrenLookup.set(parent, []);
            }
            
            const childrenList = this.childrenLookup.get(parent);
            if (!childrenList.includes(child)) {
                childrenList.push(child);
            }
        }
    }

    /**
     * Find all root nodes (nodes that never appear as children)
     * @returns {Array} - List of root nodes
     */
    findRootNodes() {
        const roots = [];
        for (const node of this.allNodes) {
            if (!this.parentLookup.has(node)) {
                roots.push(node);
            }
        }
        return roots;
    }

    /**
     * Detect cycles using iterative approach (Kahn's algorithm)
     * @param {Set} groupNodes - Nodes in current group
     * @returns {boolean} - True if cycle exists
     */
    detectCycleInGroup(groupNodes) {
        // Build in-degree map for nodes in this group
        const inDegree = new Map();
        for (const node of groupNodes) {
            inDegree.set(node, 0);
        }
        
        for (const node of groupNodes) {
            const children = this.childrenLookup.get(node) || [];
            for (const child of children) {
                if (groupNodes.has(child)) {
                    inDegree.set(child, (inDegree.get(child) || 0) + 1);
                }
            }
        }
        
        // Queue nodes with zero in-degree
        const queue = [];
        for (const [node, degree] of inDegree) {
            if (degree === 0) {
                queue.push(node);
            }
        }
        
        // Process queue
        let processedCount = 0;
        while (queue.length > 0) {
            const current = queue.shift();
            processedCount++;
            
            const neighbors = this.childrenLookup.get(current) || [];
            for (const neighbor of neighbors) {
                if (groupNodes.has(neighbor)) {
                    const newDegree = inDegree.get(neighbor) - 1;
                    inDegree.set(neighbor, newDegree);
                    if (newDegree === 0) {
                        queue.push(neighbor);
                    }
                }
            }
        }
        
        // If processed count != group size, there's a cycle
        return processedCount !== groupNodes.size;
    }

    /**
     * Group connected nodes together
     * @returns {Array} - Array of node groups
     */
    findConnectedGroups() {
        const visited = new Set();
        const groups = [];
        
        for (const node of this.allNodes) {
            if (!visited.has(node)) {
                const group = new Set();
                const stack = [node];
                
                while (stack.length > 0) {
                    const current = stack.pop();
                    if (visited.has(current)) continue;
                    
                    visited.add(current);
                    group.add(current);
                    
                    // Add children
                    const children = this.childrenLookup.get(current) || [];
                    for (const child of children) {
                        if (!visited.has(child)) {
                            stack.push(child);
                        }
                    }
                    
                    // Add parent if exists
                    if (this.parentLookup.has(current)) {
                        const parent = this.parentLookup.get(current);
                        if (!visited.has(parent)) {
                            stack.push(parent);
                        }
                    }
                }
                
                groups.push(group);
            }
        }
        
        return groups;
    }

    /**
     * Build tree structure iteratively (avoiding recursion)
     * @param {string} root - Root node
     * @returns {object} - Tree object
     */
    constructTreeIteratively(root) {
        const treeStructure = {};
        const nodeStack = [{ node: root, currentTree: treeStructure }];
        
        while (nodeStack.length > 0) {
            const { node, currentTree } = nodeStack.pop();
            
            // Initialize node in tree
            currentTree[node] = {};
            
            // Get children for this node
            const children = this.childrenLookup.get(node) || [];
            
            // Push children to stack (reverse order to maintain original order)
            for (let i = children.length - 1; i >= 0; i--) {
                const child = children[i];
                nodeStack.push({
                    node: child,
                    currentTree: currentTree[node]
                });
            }
        }
        
        return treeStructure;
    }

    /**
     * Calculate depth of a tree
     * @param {object} tree - Tree object
     * @returns {number} - Maximum depth
     */
    computeTreeDepth(tree) {
        if (!tree || Object.keys(tree).length === 0) return 0;
        
        let maxDepth = 0;
        
        const traverse = (obj, currentDepth) => {
            maxDepth = Math.max(maxDepth, currentDepth);
            
            for (const key in obj) {
                if (obj[key] && typeof obj[key] === 'object') {
                    traverse(obj[key], currentDepth + 1);
                }
            }
        };
        
        traverse(tree, 1);
        return maxDepth;
    }

    /**
     * Build all hierarchies from processed data
     * @returns {Array} - Array of hierarchy objects
     */
    buildAllHierarchies() {
        const hierarchies = [];
        const groups = this.findConnectedGroups();
        
        for (const group of groups) {
            // Find roots in this group
            let rootsInGroup = [];
            for (const node of group) {
                if (!this.parentLookup.has(node)) {
                    rootsInGroup.push(node);
                }
            }
            
            // Check if group has cycle
            const hasCycle = this.detectCycleInGroup(group);
            
            // Handle pure cycle (no roots)
            if (rootsInGroup.length === 0 && hasCycle) {
                const sortedNodes = Array.from(group).sort();
                rootsInGroup = [sortedNodes[0]];
            }
            
            // Build hierarchy for each root
            for (const root of rootsInGroup) {
                if (hasCycle) {
                    hierarchies.push({
                        root: root,
                        tree: {},
                        has_cycle: true
                    });
                } else {
                    const treeData = this.constructTreeIteratively(root);
                    const treeDepth = this.computeTreeDepth(treeData);
                    hierarchies.push({
                        root: root,
                        tree: treeData,
                        depth: treeDepth
                    });
                }
            }
        }
        
        return hierarchies;
    }

    /**
     * Calculate summary statistics
     * @param {Array} hierarchies - Built hierarchies
     * @returns {object} - Summary object
     */
    generateSummary(hierarchies) {
        const validForests = hierarchies.filter(h => !h.has_cycle);
        const cyclesFound = hierarchies.filter(h => h.has_cycle);
        
        let largestRoot = null;
        let maximumDepth = -1;
        
        for (const forest of validForests) {
            if (forest.depth > maximumDepth) {
                maximumDepth = forest.depth;
                largestRoot = forest.root;
            } else if (forest.depth === maximumDepth && largestRoot) {
                if (forest.root < largestRoot) {
                    largestRoot = forest.root;
                }
            }
        }
        
        return {
            total_valid_trees: validForests.length,
            total_cyclic_components: cyclesFound.length,
            deepest_tree_root: largestRoot || 'none'
        };
    }

    /**
     * Main processing method
     * @param {Array} inputData - Raw input data
     * @returns {object} - Complete response object
     */
    analyze(inputData) {
        // Reset all stores for fresh processing
        this.resetStores();
        
        // Step 1: Categorize all entries
        this.categorizeEntries(inputData);
        
        // Step 2: Build relationship maps
        this.buildRelationshipMaps();
        
        // Step 3: Build hierarchies
        const hierarchies = this.buildAllHierarchies();
        
        // Step 4: Generate summary
        const summary = this.generateSummary(hierarchies);
        
        // Step 5: Return complete response
        return {
            user_id: this.studentInfo.identifier,
            email_id: this.studentInfo.emailAddress,
            college_roll_number: this.studentInfo.rollNumber,
            hierarchies: hierarchies,
            invalid_entries: this.rejectedInputs,
            duplicate_edges: this.duplicateRelations,
            summary: {
                total_trees: summary.total_valid_trees,
                total_cycles: summary.total_cyclic_components,
                largest_tree_root: summary.deepest_tree_root
            }
        };
    }
}

// Export singleton instance
module.exports = new HierarchyProcessor();